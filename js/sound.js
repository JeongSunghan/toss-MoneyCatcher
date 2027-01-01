// 짧은 단일 주파수 스윕으로 만드는 아케이드 효과음. 배경 음악은 music.js에서 관리한다.
(() => {
  "use strict";

  const effects = {
    // 파형, 시작 Hz, 끝 Hz, 길이(초)
    "sfx-catch": ["sine", 780, 1650, 0.085],
    "sfx-penalty": ["triangle", 250, 60, 0.19],
    "sfx-combo": ["triangle", 440, 1930, 0.24],
    "sfx-clear": ["sine", 300, 1240, 0.34],
  };
  let context;
  let output;

  Game.Sound = {
    get context() { return context; },
    // 모바일 브라우저에서는 사용자가 누른 시점에 오디오를 준비한다.
    unlock() {
      try {
        if (!context) {
          const Audio = window.AudioContext || window.webkitAudioContext;
          if (!Audio) return;
          context = new Audio();
          output = context.createGain();
          output.gain.value = 0.12;
          output.connect(context.destination);
        }
        if (context.state !== "running") context.resume().catch(() => {});
      } catch {
        // 오디오를 지원하지 않아도 게임은 계속 진행한다.
        output = null;
      }
    },

    setMuted(muted) {
      if (!muted) this.unlock();
      if (output) output.gain.value = muted ? 0 : 0.12;
    },

    play(id, volume = 1) {
      if (!output || !output.gain.value || context.state !== "running" || !effects[id]) return;
      const [wave, from, to, duration] = effects[id];
      const now = context.currentTime;
      const osc = context.createOscillator();
      const envelope = context.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(from, now);
      osc.frequency.exponentialRampToValueAtTime(to, now + duration);
      envelope.gain.setValueAtTime(0, now);
      envelope.gain.linearRampToValueAtTime(volume, now + 0.005);
      envelope.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(envelope);
      envelope.connect(output);
      osc.start(now);
      osc.stop(now + duration);
    },
  };
})();
