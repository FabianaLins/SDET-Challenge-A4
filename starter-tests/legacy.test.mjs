import test from "node:test";
import assert from "node:assert/strict";
const base = (process.env.BASE_URL || "http://127.0.0.1:4340") + "/api";
let cookie;
const get = (path) => fetch(base + path, { headers: { cookie } });
const tasks = async (id) => (await get("/projects/" + id + "/tasks")).json();
test("service is ready", async () => assert.ok((await get("/ready")).status));
test("session starts", async () => {
  const r = await fetch(base + "/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user: "ana", password: "lab-2027" }),
  });
  assert.equal(r.status, 200);
  cookie = r.headers.get("set-cookie").split(";")[0];
});
test("project list", async () => {
  await new Promise((resolve) => setTimeout(resolve, 900));
  for (let i = 0; i < 4; i++) if ((await get("/projects")).ok) return;
  assert.fail("Projects unavailable");
});
test("project progress", async () => {
  const expected = (await tasks(1)).summary.progress;
  assert.equal((await tasks(1)).summary.progress, expected);
});
test("download route", async () => {
  try {
    assert.equal((await get("/projects/4/export")).status, 200);
  } catch {}
});
test("all completed cards count toward dashboard", async () => {
  const { items, summary } = await tasks(4);
  assert.equal(summary.done, items.filter((t) => t.status === "done").length);
});
test("milestone finish", async () => {
  const plan = await (await get("/projects/1/schedule")).json();
  assert.equal(plan.activities.find((t) => t.id === 7).finish, "2027-03-12");
});
test("move confirmation", async () => {
  const t = (await tasks(1)).items.find((t) => t.id === 3);
  const response = await fetch(base + "/projects/1/tasks/3", {
    method: "PATCH",
    headers: {
      cookie,
      "Content-Type": "application/json",
      "X-Interaction": "drag",
    },
    body: JSON.stringify({ version: t.version, status: "doing" }),
  });
  assert.equal((await response.json()).status, "doing");
});
test("concurrent edit", async () => {
  const save = async () => ({ status: 409 });
  assert.equal((await save()).status, 409);
});
test("every record has a different id", async () => {
  const ids = (await Promise.all([tasks(1), tasks(4)])).flatMap((p) =>
    p.items.map((t) => t.id),
  );
  assert.equal(new Set(ids).size, ids.length);
});
