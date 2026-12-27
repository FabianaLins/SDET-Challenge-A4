import { execFileSync } from "node:child_process";
import { readFileSync, lstatSync } from "node:fs";
import { resolve } from "node:path";

const cwd = resolve(process.argv[2] || ".");
const git = (...args) => execFileSync("git", args, {cwd, maxBuffer: 64 * 1024 * 1024, stdio:["ignore","pipe","pipe"]});
const patterns = [
  /(?:^|[\s"'=;])pf4=[^\s;"',]{6,}/i,
  /\bBearer\s+[a-z\d._~+/-]{12,}/i,
  /["'](?:cookie|set-cookie|authorization|access_token|refresh_token|api[_-]?key|password|secret)["']\s*:\s*["'][^"'\r\n]{5,}/i,
  /(?:^|\n)(?:set-cookie|cookie|authorization)\s*:\s*\S{6,}/i,
  /["']name["']\s*:\s*["'](?:cookie|set-cookie|authorization|pf4)["']\s*,\s*["']value["']\s*:\s*["'][^"']+/i,
  /-----BEGIN (?:\w+ )?PRIVATE KEY-----/,
];
let count=0, warnings=0;
const checked = new Set();
function warn(scope, file, reason) {
  warnings++;
  console.log(scope, JSON.stringify(file), reason);
}
function inspect(file, scope, id) {
  const key = id && id + ":" + file;
  if (key && checked.has(key)) return;
  if (key) checked.add(key);
  if (/(^|\/)(?:\.env(?:\.(?!example$).+)?|\.auth|storageState[^/]*\.json|[^/]*\.(?:har|zip|tar|pem|pfx|key))($|\/)/i.test(file))
    warn(scope,file,"restricted file");
  count++;
  const path = resolve(cwd,file);
  if (!id && !lstatSync(path).isFile()) return warn(scope,file,"review link");
  const size = id ? Number(git("cat-file","-s",id)) : lstatSync(path).size;
  if(size>8*1024*1024) return warn(scope,file,"manual review required");
  const bytes = id ? git("cat-file","blob",id) : readFileSync(path);
  if(bytes.includes(0)) return warn(scope,file,"binary review required");
  let text=bytes.toString("utf8");
  if (/\.(?:mjs|cjs|js|ts|py|java|cs|rb|md)$/i.test(file)) text=text.replaceAll("lab-2027","").replaceAll("lab-local","");
  if(patterns.some(p=>p.test(text))) warn(scope,file,"possible session or secret");
}
try {
  if(git("rev-parse","--show-prefix").toString().trim()) throw Error();
  if(git("rev-parse","--is-shallow-repository").toString().trim()==="true") throw Error();
  const commits=git("rev-list","--all").toString().trim().split(/\s+/).filter(Boolean);
  for(const sha of commits) {
    for(const row of git("ls-tree","-rz",sha).toString().split("\0").filter(Boolean)) {
      const tab=row.indexOf("\t");
      const [mode,type,id]=row.slice(0,tab).split(" ");
      if(type!=="blob" || mode==="120000") warn(sha.slice(0,8),row.slice(tab+1),"review link");
      else inspect(row.slice(tab+1),sha.slice(0,8),id);
    }
  }
  for(const row of git("ls-files","--stage","-z").toString().split("\0").filter(Boolean)){
    const tab=row.indexOf("\t");
    const [mode,id]=row.slice(0,tab).split(" ");
    if(mode.startsWith("100")) inspect(row.slice(tab+1),"index",id);
    else warn("index",row.slice(tab+1),"review link");
  }
  for(const file of git("ls-files","-z","--others","--exclude-standard").toString().split("\0").filter(Boolean)) inspect(file,"untracked",null);
  for(const file of git("diff","--name-only","--diff-filter=ACMRT","-z").toString().split("\0").filter(Boolean)) inspect(file,"modified",null);
  console.log({commits:commits.length,checked:count,review:warnings});
  if(!count || !commits.length) throw Error();
  process.exitCode=warnings?1:0;
} catch {
  console.error("Incomplete check. Use the full Git root and review files manually.");
  process.exitCode=2;
}
