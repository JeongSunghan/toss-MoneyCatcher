const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const calendar = require("../js/calendar");
const weekly = require("../api/weekly");
let now = Date.parse("2027-01-03T14:59:30Z");
Date.now = () => now;
let cookie;
async function call(body, expected = 200) {
  const req = { method: body ? "POST" : "GET", body,
    headers: { cookie, "content-type": "application/json" } };
  const res = {
    setHeader(k, v) { if (k === "Set-Cookie") cookie = v.split(";")[0]; },
    status(code) { assert.equal(code, expected); return this; },
    json(data) { return data; },
  };
  return weekly(req, res);
}
async function test() {
  assert.equal(calendar().week, "2026-12-28");
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  await call(null, 503);
  process.env.UPSTASH_REDIS_REST_URL = "https://test.invalid";
  process.env.UPSTASH_REDIS_REST_TOKEN = "test";
  // Run the actual Lua scripts and commands against an isolated test container.
  let protocol = "-3";
  global.fetch = async (_, opts) => {
    const output = execFileSync("docker", ["exec", "mc-redis", "redis-cli", protocol, "--json",
      ...JSON.parse(opts.body).map(String)], { encoding: "utf8" });
    return { ok: true, json: async () => ({result: JSON.parse(output)}) };
  };
  assert.deepEqual((await call()).rows, []);
  for (const score of [100, 50, 250]) {
    const { ticket, name } = await call({action: "start"});
    const submit = {action: "submit", ticket, score, ms: 4000};
    await call(submit, 409);
    now += 5000;
    await call({...submit, score: -1}, 400);
    assert.deepEqual((await call(submit)).rows, [{name, score: Math.max(100, score)}]);
    await call(submit, 409);
    protocol = "-2";
    assert.deepEqual((await call()).rows, [{name, score: Math.max(100, score)}]);
    protocol = "-3";
  }
  now += 15000;
  assert.equal(calendar().week, "2027-01-04");
  assert.deepEqual((await call()).rows, []);
  console.log("Weekly Redis tests passed");
}
test().catch(error => { console.error(error); process.exitCode = 1; });
