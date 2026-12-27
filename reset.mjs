import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

const action = process.argv[2];
if (!["4.0.0", "4.1.0", "stop"].includes(action) || process.argv.length !== 3) {
  throw Error("Usage: node reset.mjs 4.0.0 | 4.1.0 | stop");
}
const project = "sdet-a4-rehearsal";
const version = action === "stop" ? "4.0.0" : action;
const config = {
  services: {
    db: {
      image: "postgres:17-alpine",
      environment: { POSTGRES_USER: "lab", POSTGRES_PASSWORD: "lab-local", POSTGRES_DB: "sdet_challenge" },
      ports: ["127.0.0.1:15444:5432"],
      tmpfs: ["/var/lib/postgresql/data"],
      healthcheck: {test: ["CMD-SHELL", "pg_isready -U lab -d sdet_challenge"], interval: "2s", timeout: "3s", retries: 30},
    },
    web: {
      image: "sdet-challenge-a4:" + version,
      environment: { DATABASE_URL: "postgres://lab:lab-local@db:5432/sdet_challenge" },
      ports: ["127.0.0.1:4344:3000"],
      depends_on: {db: {condition: "service_healthy"}},
      healthcheck: {test: ["CMD", "node", "-e", "fetch('http://127.0.0.1:3000/api/ready').then(r=>process.exit(r.ok?0:1))"], interval: "2s", timeout: "3s", retries: 30},
    },
  },
};
function compose(...args) {
  execFileSync("docker", ["compose", "-p", project, "-f", "-", ...args], {
    input: JSON.stringify(config), stdio: ["pipe", "inherit", "inherit"],
  });
}
if (action === "stop") {
  compose("down");
  process.exit(0);
}
compose("up", "-d", "--force-recreate", "--pull", "never", "--wait", "--wait-timeout", "100");
const base = "http://127.0.0.1:4344/api";
async function request(path, options) {
  const response = await fetch(base + path, {...options, signal: AbortSignal.timeout(6000)});
  assert.equal(response.status, 200, path);
  return response;
}
const ready = await (await request("/ready")).json();
assert.equal(ready.version, version);
assert.equal(ready.ready, true);
const login = await request("/login", {
  method: "POST", headers: {"Content-Type":"application/json"},
  body: JSON.stringify({user:"ana",password:"lab-2027"}),
});
const headers = {cookie:login.headers.get("set-cookie").split(";")[0]};
const read = async path => (await request(path, {headers})).json();
const plan = await read("/projects/4/schedule");
assert.equal(plan.version, 1);
assert.equal(plan.start, "2027-03-01");
assert.deepEqual(plan.holidays, ["2027-03-10"]);
assert.deepEqual(plan.activities.map(a=>[a.id,a.duration,a.links]), [
  [1,7,[]],[2,2,[[1,"FS",0]]],[3,6,[]],[4,0,[[2,"FS",0],[3,"FS",0]]],
]);
const task = await read("/projects/1/tasks/3");
assert.equal(task.status,"todo");
assert.equal(task.version,1);
await fetch(base + "/logout",{method:"POST",headers});
console.log("RESET OK | " + version + " | Orbita v1 [7,2,6,0] | 2027-03-10 | Aurora #3 todo v1 | http://127.0.0.1:4344 | DB 15444");
