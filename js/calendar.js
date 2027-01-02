// 한국 시간 0시, 월요일을 기준으로 브라우저와 랭킹 서버의 경계를 맞춘다.
(function () {
  const DAY = 86400000;
  function calendar(now = Date.now()) {
    const day = Math.floor((now + 9 * 3600000) / DAY);
    const monday = day - (day + 3) % 7;
    const date = n => new Date(n * DAY).toISOString().slice(0, 10);
    return { day, today: date(day), week: date(monday), sunday: date(monday + 6) };
  }
  if (typeof module !== "undefined") module.exports = calendar;
  else Game.calendar = calendar;
})();
