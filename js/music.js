// Byte Lanterns by Sheetwise Studio (CC0). Use the same unlocked AudioContext as SFX.
(() => {
  "use strict";
  const buffers = new Map();
  let selected = null;
  let playing = null;
  let savedOffset = 0;
  let revision = 0;
  let muted = false;
  let paused = false;
  let away = document.hidden;

  async function decode(context, name) {
    for (const format of ["ogg", "flac"]) {
      try {
        const response = await fetch("assets/bgm/" + name + "." + format);
        if (response.ok) return await context.decodeAudioData(await response.arrayBuffer());
      } catch {
        // Older WebKit can decode FLAC even when Ogg Vorbis is unavailable.
      }
    }
    throw new Error("Cannot decode " + name);
  }

  function load(context, name) {
    if (!buffers.has(name)) {
      if (buffers.size >= 3) buffers.delete(buffers.keys().next().value);
      const request = decode(context, name);
      buffers.set(name, request);
      request.catch(() => {
        if (buffers.get(name) === request) buffers.delete(name);
      });
    }
    return buffers.get(name);
  }

  function stop(fade) {
    if (!playing) return;
    const {source, gain, start} = playing;
    const now = source.context.currentTime;
    savedOffset = (now-start) % source.buffer.duration;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0, now+fade);
    source.stop(now+fade);
    playing = null;
  }

  async function sync() {
    const id = ++revision;
    const context = Game.Sound.context;
    if (!context || !selected || muted || paused || away) {
      stop(0.02);
      return;
    }
    if (playing?.name === selected) return;
    const name = selected;
    try {
      const buffer = await load(context, name);
      if (revision !== id) return;
      stop(0.18);
      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = buffer;
      source.loop = true;
      source.connect(gain);
      gain.connect(context.destination);
      const now = context.currentTime;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.16, now+0.18);
      const offset = savedOffset % buffer.duration;
      source.start(now, offset);
      playing = {name, source, gain, start: now-offset};
    } catch {
      // Keep gameplay and effects available if an audio request fails.
      if (id === revision) stop(0.05);
    }
  }

  Game.Music = {
    get current() { return playing?.name || null; },
    select(name) {
      if (name === selected) return;
      selected = name;
      stop(0.18);
      savedOffset = 0;
      sync();
    },
    setPaused(value) {
      if (paused === value) return;
      paused = value;
      sync();
    },
    setMuted(value) {
      muted = value;
      sync();
    },
    prepare(name) {
      const context = Game.Sound.context;
      if (context && !muted) load(context, name);
    }
  };

  function hide(value) {
    if (away === value) return;
    away = value;
    sync();
  }
  document.addEventListener("visibilitychange", () => hide(document.hidden));
  window.addEventListener("pagehide", () => hide(true));
  window.addEventListener("pageshow", () => hide(document.hidden));
})();
