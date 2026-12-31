(() => {
  "use strict";

  const held = new Set();
  const movementKeys = new Set(["ArrowLeft", "KeyA", "ArrowRight", "KeyD"]);

  Game.InputSystem = {
    pointerId: null,
    mouseTargetX: null,

    init() {
      held.clear();
      this.tapTarget = null;
      this.pointerId = null;
      this.mouseTargetX = null;
    },

    direction() {
      const right = held.has("ArrowRight") || held.has("KeyD");
      const left = held.has("ArrowLeft") || held.has("KeyA");
      return Number(right) - Number(left);
    },

    clientToWorldX(clientX, cvs, world) {
      const rect = cvs.getBoundingClientRect();
      const x = (clientX - rect.left - rect.width / 2) / world.scale + world.w / 2;
      const edge = Game.AgentSystem.agent.w / 2;
      return Math.max(edge, Math.min(world.w - edge, x));
    },

    setupEventListeners(cvs, world) {
      window.addEventListener("keydown", e => {
        if (!movementKeys.has(e.code) || Game.paused() || e.altKey || e.metaKey || e.ctrlKey) return;
        e.preventDefault();
        this.tapTarget = null;
        held.add(e.code);
      });
      window.addEventListener("keyup", e => held.delete(e.code));

      // 터치·펜·마우스를 동일한 경로로 처리하고 캔버스 밖에서도 해제를 받는다.
      cvs.addEventListener("pointerdown", e => {
        if (e.button !== 0 || !e.isPrimary || this.pointerId !== null ||
            Game.paused() || Game.getMeetingCallStopped()) return;
        cvs.setPointerCapture(e.pointerId);
        this.tapTarget = null;
        this.pointerId = e.pointerId;
        this.mouseTargetX = this.clientToWorldX(e.clientX, cvs, world);
        const a = Game.AgentSystem.agent;
        if (a.push) return;
        if (Game.Challenges.coffee === 1) {
          this.tapTarget = this.mouseTargetX;
          return;
        }
        const x = Game.Challenges.coffee === 2 ? world.w-this.mouseTargetX : this.mouseTargetX;
        if (x !== a.x) {
          a.face = Math.sign(x-a.x);
          a.runningUntil = Game.elapsedMs()+125;
          a.x = x;
        }
      });
      cvs.addEventListener("pointermove", e => {
        if (this.pointerId !== e.pointerId || Game.getMeetingCallStopped()) return;
        this.tapTarget = null;
        this.mouseTargetX = this.clientToWorldX(e.clientX, cvs, world);
      });
      for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
        cvs.addEventListener(name, e => {
          if (this.pointerId !== e.pointerId) return;
          this.pointerId = null;
          this.mouseTargetX = null;
        });
      }
      cvs.addEventListener("contextmenu", e => e.preventDefault());
    },
  };
})();
