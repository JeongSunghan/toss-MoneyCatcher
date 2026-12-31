// Vercel Node function. The Redis token never enters the browser.
const { randomBytes, createHash } = require("node:crypto");
const calendar = require("../js/calendar.js");

const limit = `
  local count = redis.call("INCR", KEYS[1])
  if count == 1 then redis.call("EXPIRE", KEYS[1], 60) end
  return count
`;
const submit = `
  local started = redis.call("GET", KEYS[1])
  if not started then return 0 end
  local ms = tonumber(ARGV[1]) - tonumber(started)
  if ms < 3000 or tonumber(ARGV[2]) > ms + 1500 then return 0 end
  redis.call("DEL", KEYS[1])
  redis.call("ZADD", KEYS[2], "GT", ARGV[3], ARGV[4])
  redis.call("ZREMRANGEBYRANK", KEYS[2], 0, -101)
  redis.call("EXPIRE", KEYS[2], 1209600)
  return 1
`;

module.exports = async function weekly(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  const fail = (code, error) => res.status(code).json({ error });
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url?.startsWith("https://") || !token) return fail(503, "offline");
  if (!["GET", "POST"].includes(req.method)) return fail(405, "method");
  if (req.method === "POST" && (!req.headers["content-type"]?.startsWith("application/json") ||
      req.headers["sec-fetch-site"] === "cross-site")) return fail(403, "request");

  const redis = async (...cmd) => {
    const response = await fetch(url, {
      method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify(cmd), signal: AbortSignal.timeout(3000),
    });
    const data = await response.json();
    if (!response.ok || data.error) throw new Error("redis");
    return data.result;
  };
  const now = Date.now();
  const { week } = calendar(now);
  const env = process.env.VERCEL_ENV === "production" ? "live" : "test";
  const prefix = "mc:" + env + ":{" + week + "}:";
  const board = prefix + "board";
  const digest = value => createHash("sha256").update(prefix + value).digest("hex");
  const id = req.headers.cookie?.match(/(?:^|; *)mc_player=([a-f0-9]{32})(?:;|$)/)?.[1];
  const player = id || randomBytes(16).toString("hex");
  const name = "MC-" + digest(player).slice(0, 10).toUpperCase();
  const runKey = ticket => prefix + name + ":" + ticket;
  try {
    if (req.method === "POST") {
      const ip = req.headers["x-real-ip"] || req.socket?.remoteAddress || "unknown";
      if (await redis("EVAL", limit, 1, prefix + "rate:" + digest(ip)) > 40) return fail(429, "rate");
      const { action, ticket, score, ms } = req.body || {};
      if (action === "start") {
        const key = randomBytes(16).toString("hex");
        if (!id) res.setHeader("Set-Cookie", "mc_player=" + player +
          "; Secure; HttpOnly; SameSite=Strict; Path=/api; Max-Age=1209600");
        await redis("SET", runKey(key), now, "EX", 7200);
        return res.status(200).json({ ticket: key, name, week });
      }
      if (action !== "submit" || !id || !/^[a-f0-9]{32}$/.test(ticket) ||
          !Number.isSafeInteger(ms) || ms < 3000 || ms > 7200000 ||
          !Number.isSafeInteger(score) || score <= 0 || score > Math.ceil(ms / 180) * 200000) {
        return fail(400, "score");
      }
      const ok = await redis("EVAL", submit, 2, runKey(ticket), board, now, ms, score, name);
      if (!ok) return fail(409, "invalid_run");
    }
    // RESP2 returns alternating values, RESP3 returns pairs.
    const flat = (await redis("ZREVRANGE", board, 0, 9, "WITHSCORES")).flat();
    const rows = [];
    for (let i = 0; i < flat.length; i += 2) rows.push({ name: flat[i], score: Number(flat[i+1]) });
    return res.status(200).json({ week, rows, name: id ? name : null });
  } catch {
    return fail(503, "offline");
  }
};
