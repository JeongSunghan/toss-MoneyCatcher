(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const store = Game.StatsSystem;
  const won = n => n.toLocaleString("ko-KR") + "원";
  const valid = n => Number.isSafeInteger(n) && n >= 0;
  const value = n => valid(n) ? n : 0;
  const dialog = $("hub");
  const panel = $("hub-content");
  let stats;
  let data;
  let tab = "daily";
  let persistent = true;

  function load() {
    let raw;
    try { raw = JSON.parse(store.read("mc.season")); } catch { raw = null; }
    const rows = Array.isArray(raw?.rows) ? raw.rows.filter(r =>
      valid(r?.score) && valid(r.ms) && valid(r.at) && r.at <= Date.now()
    ).slice(0, 10) : [];
    return {
      date: raw?.date, week: raw?.week, rows,
      games: value(raw?.games), cash: value(raw?.cash), combo: value(raw?.combo),
      seconds: value(raw?.seconds), best: value(raw?.best),
      golden: raw?.golden === true,
      cat: raw?.cat === true,
      suit: ["navy","mint","gold"].includes(raw?.suit) ? raw.suit : "navy",
    };
  }

  function sync() {
    const cal = Game.calendar();
    if (data.date !== cal.today) {
      Object.assign(data, { date: cal.today, games: 0, cash: 0, combo: 0, seconds: 0, best: 0 });
    }
    if (data.week !== cal.week) Object.assign(data, { week: cal.week, rows: [] });
    return cal;
  }

  function missions(day) {
    const pool = [
      ["현금 30개 받기", "cash", 30], ["한 판에 10콤보", "combo", 10],
      ["누적 60초 생존", "seconds", 60], ["한 판에 1만원", "best", 10000],
    ];
    return [["두 판 완주", "games", 2], pool[day % 4], pool[(day + 1) % 4]];
  }

  function save() {
    persistent = store.write("mc.season", JSON.stringify(data));
  }

  function node(tag, text, cls) {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }
  function line(label, detail, done = false) {
    const row = node("div", null, "entry" + (done ? " done" : ""));
    row.append(node("span", label), node("b", detail));
    panel.append(row);
    return row;
  }
  function choice(label, active, select, locked = false) {
    const button = node("button", label, "ghost");
    button.disabled = locked;
    button.setAttribute("aria-pressed", String(active));
    button.onclick = () => { select(); save(); render(); };
    return button;
  }

  function wardrobe() {
    const preview = node("canvas");
    preview.width = 260;
    preview.height = 120;
    preview.setAttribute("aria-label", "선택한 캐릭터 미리보기");
    const ctx = preview.getContext("2d");
    Game.AgentSystem.drawPixelAgent(ctx, 130, 47, 128, 0, false, 1);
    const characters = node("div", null, "choices");
    characters.append(choice("직장인", !data.cat, () => data.cat = false),
      choice("고양이 대리", data.cat, () => data.cat = true));
    const suits = node("div", null, "choices");
    for (const [key, name] of [["navy","네이비"],["mint","민트"],["gold","골드"]]) {
      const locked = key === "gold" && !data.golden;
      suits.append(choice(name + (locked ? " 🔒" : ""), key === data.suit,
        () => data.suit = key, locked));
    }
    panel.append(preview, characters, suits,
      node("p", "외형만 바뀌며 이동 속도와 판정은 동일합니다."),
      choice("효과 줄이기 " + (Game.FX.reduced ? "켜짐" : "꺼짐"), Game.FX.reduced, () => {
        Game.FX.setReduced(!Game.FX.reduced);
      }));
  }

  async function online() {
    const hint = node("p", "서버 연결 확인 중…");
    panel.append(hint);
    try {
      const board = await Game.Weekly.read();
      if (!hint.isConnected) return;
      hint.textContent = "참여하면 다음 판부터 익명 ID와 최고 금액이 공개됩니다. 이 브라우저의 쿠키로 구분합니다.";
      panel.append(choice(Game.Weekly.enabled ? "참여 중 · 끄기" : "주간 랭킹 참여", Game.Weekly.enabled,
        () => { Game.Weekly.enabled = !Game.Weekly.enabled; }));
      if (board.name) panel.append(node("p", "내 ID · " + board.name));
      if (!board.rows.length) panel.append(node("p","아직 등록된 기록이 없습니다."));
      board.rows.forEach((r, i) => line((i+1) + "위  " + r.name, won(r.score), r.name === board.name));
    } catch {
      hint.textContent = "서버에 연결할 수 없습니다. 기기 랭킹은 계속 이용할 수 있습니다.";
      if (Game.Weekly.enabled) panel.append(choice("온라인 참여 끄기", true, () => Game.Weekly.enabled = false));
    }
  }

  function render() {
    const cal = sync();
    for (const button of dialog.querySelectorAll("[data-view]")) {
      button.setAttribute("aria-pressed", String(button.dataset.view === tab));
    }
    panel.replaceChildren();
    panel.scrollTop = 0;
    if (!persistent) panel.append(node("p", "이 탭에서만 기록이 유지됩니다."));
    if (tab === "daily") {
      panel.append(node("p", cal.today + " · 매일 자정 갱신 (한국 시간)"));
      for (const [title, key, goal] of missions(cal.day)) {
        const current = Math.min(goal, data[key]);
        const row = line(title, current === goal ? "✓ 완료" : current + " / " + goal, current === goal);
        const bar = node("progress");
        bar.max = goal;
        bar.value = current;
        bar.setAttribute("aria-label", title);
        row.append(bar);
      }
      panel.append(node("p", data.golden ? "골드 스킨을 획득했어요." :
        "하루 미션 3개를 모두 깨면 골드 스킨을 영구 획득해요. 게임이 끝나면 반영됩니다."));
    } else if (tab === "badges") {
      const count = Object.values(stats.achievements).filter(Boolean).length;
      panel.append(node("p", "누적 업적  " + count + " / " + store.milestones.length));
      for (const m of store.milestones) {
        const done = stats.achievements[m.id];
        line((done ? "✓ " : "◇ ") + m.name, m.desc, done);
      }
    } else if (tab === "look") wardrobe();
    else {
      panel.append(node("p", cal.week + " ~ " + cal.sunday + " · 한국 시간"));
      if (tab === "online") online();
      else {
        if (!data.rows.length) panel.append(node("p", "이번 주 첫 기록을 남겨 보세요."));
        data.rows.forEach((r, i) => line((i+1) + "위  ·  " + Math.floor(r.ms/1000) + "초", won(r.score), i === 0));
        panel.append(node("p", "이 브라우저에서 끝낸 게임 중 상위 10개입니다."));
      }
    }
  }

  Game.Hub = {
    init(playerStats) {
      stats = playerStats;
      data = load();
      if (!data.golden && data.suit === "gold") data.suit = "navy";
      sync();
      for (const btn of document.querySelectorAll("[data-view]")) {
        btn.onclick = () => {
          tab = btn.dataset.view;
          if (!dialog.open) dialog.showModal();
          render();
        };
      }
      $("close-hub").onclick = () => dialog.close();
    },
    get view() { return tab; },
    get cat() { return data.cat; },
    get suit() { return data.suit; },
    start() { Game.Weekly.start(); },
    finish({ score, combo, time, items, previous }) {
      const cal = sync();
      const tasks = missions(cal.day);
      const completed = () => tasks.filter(([, key, goal]) => data[key] >= goal).length;
      const before = completed();
      data.games++;
      data.seconds += Math.floor(time);
      data.combo = Math.max(data.combo, combo);
      data.best = Math.max(data.best, score);
      for (const [type, n] of Object.entries(items)) if (type.startsWith("cash")) data.cash += n;
      const ms = Math.floor(time * 1000);
      const row = { score, ms, at: Date.now() };
      data.rows.push(row);
      data.rows.sort((a,b) => b.score - a.score || a.at - b.at);
      data.rows.length = Math.min(data.rows.length, 10);
      const rank = data.rows.indexOf(row) + 1;
      const unlock = !data.golden && completed() === 3;
      if (unlock) data.golden = true;
      save();
      const extra = node("div", null, "season-result");
      const summary = ["오늘 미션 " + completed() + "/3"];
      if (rank) summary.push("기기 주간 " + rank + "위");
      if (unlock) summary.push("골드 스킨 획득!");
      else if (completed() > before) summary.push("미션 성공!");
      for (const { id, name } of store.milestones) {
        if (!previous[id] && stats.achievements[id]) summary.push("★ " + name);
      }
      extra.append(node("div", summary.join(" · ")));
      const status = node("div");
      extra.append(status);
      Game.Weekly.finish(score, ms, status);
      return extra;
    },
  };
})();
