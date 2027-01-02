(() => {
  "use strict";
  let ticket;
  let pending = Promise.resolve();
  let enabled = Game.StatsSystem.read("mc.online") === "1";
  const api = async body => {
    const response = await fetch("/api/weekly", {
      cache: "no-store", signal: AbortSignal.timeout(6500),
      ...(body && { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body) }),
    });
    if (!response.ok) throw new Error("offline");
    return response.json();
  };

  Game.Weekly = {
    get enabled() { return enabled; },
    set enabled(value) {
      enabled = value;
      if (!value) ticket = null;
      Game.StatsSystem.write("mc.online", value ? "1" : "0");
    },
    start() {
      ticket = enabled ? api({ action: "start" }).catch(() => null) : null;
    },
    finish(score, ms, node) {
      const current = ticket;
      ticket = null;
      if (!enabled || !current || !score) return;
      node.textContent = "온라인 등록 중…";
      pending = current.then(run => {
        if (!enabled || !run) throw new Error("offline");
        return api({ action: "submit", ticket: run.ticket, score, ms: Math.floor(ms) });
      }).then(data => {
        node.textContent = "주간 기록 등록 · " + data.name;
      }).catch(() => {
        node.textContent = "온라인 등록 실패 · 이 기기에서 기록을 확인하세요.";
      });
    },
    async read() {
      await pending;
      return api();
    },
  };
})();
