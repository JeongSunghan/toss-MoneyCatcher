/**
 * render.js - 렌더링 시스템
 */
(function() {
  "use strict";

  window.Game = window.Game || {};

  Game.RenderSystem = {
    clear(ctx, cvs) {
      const canvasWidth = cvs.clientWidth || Game.config.WORLD_WIDTH;
      const canvasHeight = cvs.clientHeight || Game.config.WORLD_HEIGHT;
      ctx.clearRect(0, 0, canvasWidth, canvasHeight);
    },

    drawImageOrCircle(ctx, cvs, world, img, x, y, r, fallbackColor, label, type) {
      const displayWidth = cvs.clientWidth;
      const displayHeight = cvs.clientHeight;
      const s = world.scale,
        ox = (displayWidth - world.w * s) / 2,
        oy = (displayHeight - world.h * s) / 2;
      const cx = ox + x * s,
        cy = oy + y * s;

      if (img && img.complete && img.naturalWidth > 0) {
        const isCoin = type && (type === "cash10" || type === "cash50" ||
                                 type === "cash100" || type === "cash500");
        const isBill = type && (type === "cash1000" || type === "cash5000" ||
                                type === "cash10000" || type === "cash50000");

        if (isCoin) {
          ctx.save();
          const coinSize = r * 2 * s * 1.1;
          const coinRadius = coinSize / 2;

          ctx.beginPath();
          ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
          ctx.arc(cx + 3, cy + 3, coinRadius * 0.95, 0, Math.PI * 2);
          ctx.fill();

          ctx.beginPath();
          ctx.arc(cx, cy, coinRadius, 0, Math.PI * 2);
          ctx.clip();

          ctx.drawImage(img, cx - coinSize / 2, cy - coinSize / 2, coinSize, coinSize);
          ctx.restore();
        } else if (isBill) {
          ctx.save();
          const billWidth = r * 2 * s * 1.6;
          const billHeight = r * 2 * s * 1.0;

          ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
          ctx.fillRect(cx - billWidth / 2 + 3, cy - billHeight / 2 + 3, billWidth, billHeight);

          ctx.drawImage(img, cx - billWidth / 2, cy - billHeight / 2, billWidth, billHeight);
          ctx.restore();
        } else {
          ctx.save();
          const sz = r * 2 * s * 1.2;

          ctx.beginPath();
          ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
          ctx.arc(cx + 2, cy + 2, sz / 2 * 0.95, 0, Math.PI * 2);
          ctx.fill();

          ctx.drawImage(img, cx - sz / 2, cy - sz / 2, sz, sz);
          ctx.restore();
        }
      } else {
        ctx.save();
        ctx.beginPath();
        ctx.fillStyle = fallbackColor;
        ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
        ctx.shadowBlur = 4;
        ctx.arc(cx, cy, r * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = `bold ${Math.floor(r * s * 0.8)}px "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
        ctx.shadowBlur = 2;
        ctx.fillText(label, cx, cy);
        ctx.restore();
      }
    },

    drawDrop(ctx, cvs, world, d, IMG, COLOR, LABEL) {
      this.drawImageOrCircle(
        ctx, cvs, world,
        IMG[d.type], d.x, d.y, d.r,
        COLOR[d.type] || "#999",
        LABEL[d.type] || "?",
        d.type
      );
    },

    drawParticles(ctx, cvs, world, particles) {
      const displayWidth = cvs.clientWidth;
      const displayHeight = cvs.clientHeight;
      const s = world.scale,
        ox = (displayWidth - world.w * s) / 2,
        oy = (displayHeight - world.h * s) / 2;

      ctx.save();
      for (const p of particles) {
        if (!p.active) continue;

        const px = ox + p.x * s,
          py = oy + p.y * s;
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        const size = Math.max(1,Math.round(p.size * s * p.life));
        ctx.fillRect(Math.round(px), Math.round(py), size, size);
      }
      ctx.restore();
    },

    drawOvertimeModeOverlay(ctx, cvs) {
      const canvasWidth = cvs.clientWidth || Game.config.WORLD_WIDTH;
      const canvasHeight = cvs.clientHeight || Game.config.WORLD_HEIGHT;
      ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    },

    drawRealEstateBoomOverlay(ctx, cvs) {
      const canvasWidth = cvs.clientWidth || Game.config.WORLD_WIDTH;
      const canvasHeight = cvs.clientHeight || Game.config.WORLD_HEIGHT;
      const overlayHeight = canvasHeight * 0.3;
      ctx.fillStyle = "rgba(139, 111, 71, 0.7)";
      ctx.fillRect(0, canvasHeight - overlayHeight, canvasWidth, overlayHeight);
      ctx.fillStyle = "rgba(92, 70, 50, 0.8)";
      for (let i = 0; i < 5; i++) {
        const x = (canvasWidth / 6) * (i + 1);
        const width = canvasWidth / 10;
        const height = overlayHeight * (0.5 + ((i * 13) % 7) / 14);
        ctx.fillRect(x - width / 2, canvasHeight - height, width, height);
      }
    },

    drawMagnetRange(ctx, cvs, world, agent) {
      if (!agent) return;

      ctx.save();

      const displayWidth = cvs.clientWidth;
      const displayHeight = cvs.clientHeight;
      const s = world.scale;
      const ox = (displayWidth - world.w * s) / 2;
      const oy = (displayHeight - world.h * s) / 2;

      const px = ox + agent.x * s;
      const py = oy + agent.y * s;

      const agentSpriteHeight = (agent.h || 32) * s * 1.25;
      const agentOffsetY = 8 * s;

      const iconY = py - agentSpriteHeight / 2 - agentOffsetY - 15 * s;
      const iconX = px;

      const time = Game.elapsedMs() / 1000;
      const pulseScale = Game.FX.reduced ? 1 : 1.0 + Math.sin(time * 3) * 0.1;
      const fontSize = 24 * pulseScale * s;

      ctx.font = `${fontSize}px Arial`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      ctx.shadowColor = "rgba(78, 205, 196, 0.5)";
      ctx.shadowBlur = 8;

      ctx.fillText("🧲", iconX, iconY);

      ctx.restore();
    },

    render(ctx, cvs, world, state) {
      const {
        IMG, COLOR, LABEL, ITEM,
        drops, particles,
        AgentSystem, BuffSystem, ComboSystem,
        hasDebuff, DEBUFFS, BUFFS,
      } = state;

      this.clear(ctx, cvs);
      Game.FX.background(ctx, cvs);

      const now = Game.elapsedMs();
      const shouldShake = !Game.FX.reduced && world.shakeT > now;
      if (shouldShake) {
        ctx.save();
        ctx.translate(
          (Math.random() * 2 - 1) * world.shakeAmp,
          (Math.random() * 2 - 1) * world.shakeAmp
        );
      }

      ctx.save();

      for (const d of drops) {
        if (d && d.alive) {
          if (hasDebuff && hasDebuff(DEBUFFS.FOMO_SYNDROME) && (d.type === ITEM.TAX || d.type === ITEM.DEBT)) {
            const fakeType = ITEM.CASH1000;
            this.drawImageOrCircle(
              ctx, cvs, world,
              IMG[fakeType], d.x, d.y, d.r,
              COLOR[fakeType] || "#999",
              LABEL[fakeType] || "?",
              fakeType
            );
          } else {
            if (d.type === ITEM.TAX || d.type === ITEM.DEBT) Game.FX.warning(ctx, world, d);
            this.drawDrop(ctx, cvs, world, d, IMG, COLOR, LABEL);
          }
        }
      }

      if (!Game.FX.reduced) this.drawParticles(ctx, cvs, world, particles);

      let agent = null;
      if (AgentSystem) {
        agent = AgentSystem.agent || null;
        if (AgentSystem.drawAgentSprite) {
          AgentSystem.drawAgentSprite(ctx, cvs, world, IMG);
        }
      }

      ctx.restore();

      if (BuffSystem && BuffSystem.hasBuff && BuffSystem.hasBuff(BUFFS.MAGNET) && agent) {
        this.drawMagnetRange(ctx, cvs, world, agent);
      }

      if (hasDebuff && hasDebuff(DEBUFFS.OVERTIME_MODE)) {
        this.drawOvertimeModeOverlay(ctx, cvs);
      }

      if (hasDebuff && hasDebuff(DEBUFFS.REAL_ESTATE_BOOM)) {
        this.drawRealEstateBoomOverlay(ctx, cvs);
      }

      Game.FX.overlay(ctx, cvs, world, agent);

      if (shouldShake) {
        ctx.restore();
      }
    },
  };
})();
