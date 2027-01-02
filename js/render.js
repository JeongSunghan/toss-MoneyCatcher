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

    // Original pixel art. World units keep labels readable on high-DPI screens.
    drawToken(ctx, type, title) {
      const box = (x,y,w,h,color) => {
        ctx.fillStyle = color;
        ctx.fillRect(x,y,w,h);
      };
      const ink = "#14253f";
      const label = (value, color, width, size=14) => {
        ctx.font = "bold "+size+"px NeoDunggeunmo, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = color;
        ctx.fillText(value,0,1,width);
      };
      if (type.startsWith("cash")) {
        const amount = Number(type.slice(4));
        if (amount < 1000) {
          const color = {10:"#ef9955",50:"#a6dee2",100:"#e5ecff",500:"#ffdc52"}[amount];
          for (const [r,c] of [[18,ink],[16,color],[13,"#0004"],[11,color]]) {
            for (let y=-r;y<r;y+=2) {
              const x = Math.round(Math.sqrt(r*r-(y+1)**2));
              box(-x,y,2*x,2,c);
            }
          }
          box(-7,-14,11,2,"#fff9");
          label(amount,ink,27);
        } else {
          const color = {1000:"#90d5ff",5000:"#ffc08b",10000:"#79efb6",50000:"#ffe481"}[amount];
          box(-28,-16,56,32,ink);
          box(-26,-14,52,28,color);
          box(-23,-11,46,22,"#11254266");
          box(-21,-9,42,18,color);
          for (const x of [-24,20]) {
            box(x,-12,4,4,ink);
            box(x,8,4,4,ink);
          }
          box(-19,-14,18,2,"#fff9");
          label(amount,ink,39);
        }
        return;
      }
      if (type === Game.ITEM.EXPENSE) {
        box(-32,-17,64,32,"#611a2b");
        box(-30,-15,60,28,"#ffdad0");
        box(-30,-15,60,6,"#ed4141");
        for (let x=-30;x<30;x+=8) box(x,12,4,5,"#611a2b");
        label(title,"#861431",57);
        return;
      }
      if (type === "tax" || type === "debt") {
        box(-21,-15,42,30,"#50162a");
        box(-16,-19,32,38,"#50162a");
        box(-18,-12,36,24,"#d12e41");
        box(-14,-16,28,32,"#d12e41");
        box(-6,-13,12,3,"#ffe5c7");
        label(type === "tax" ? "세금" : "빚","#fff",34,15);
        return;
      }
      box(-21,-15,42,30,ink);
      box(-17,-19,34,38,ink);
      const color = Game.config.COLOR[type] || "#99fff3";
      box(-18,-12,36,24,color);
      box(-14,-16,28,32,color);
      box(-11,-14,13,2,"#fffc");
      const text = {buff_golden_time:"퇴근",buff_stock_boom:"떡상"}[type] || Game.config.LABEL[type];
      label(text,type === "buff_stock_boom" ? "#fff" : ink,33);
    },

    drawDrop(ctx, d) {
      const mask = Game.Challenges.disguise(d);
      const type = mask?.fake ? Game.ITEM.CASH1000 : d.type;
      ctx.save();
      ctx.translate(Math.round(d.x),Math.round(d.y));
      if (mask?.glitch && !Game.FX.reduced) {
        ctx.fillStyle = "#dd164f";
        ctx.fillRect(-28,-10,58,5);
        ctx.fillStyle = "#61ffff";
        ctx.fillRect(-32,6,61,4);
        ctx.translate(Math.floor(Game.elapsedMs()/32)%2 ? -3 : 3,0);
      }
      this.drawToken(ctx,type,d.title);
      if (mask && Game.FX.reduced && mask.fake) {
        ctx.fillStyle = "#ff4056";
        ctx.fillRect(-6,-13,12,4);
      }
      ctx.restore();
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

    render(ctx, cvs, world, {drops,particles,AgentSystem}) {
      const w = cvs.clientWidth, h = cvs.clientHeight, s = world.scale;
      this.clear(ctx,cvs);
      Game.FX.background(ctx,cvs);
      ctx.save();
      if (!Game.FX.reduced && world.shakeT > Game.elapsedMs()) {
        ctx.translate((Math.random()*2-1)*world.shakeAmp,(Math.random()*2-1)*world.shakeAmp);
      }
      ctx.save();
      ctx.translate((w-world.w*s)/2,(h-world.h*s)/2);
      ctx.scale(s,s);
      Game.Challenges.draw(ctx,world);
      for (const d of drops) if (d?.alive) this.drawDrop(ctx,d);
      ctx.restore();
      for (const d of drops) {
        if (d?.alive && [Game.ITEM.TAX,Game.ITEM.DEBT,Game.ITEM.EXPENSE].includes(d.type)
          && !Game.Challenges.disguise(d)?.fake) Game.FX.warning(ctx,world,d);
      }
      if (!Game.FX.reduced) this.drawParticles(ctx,cvs,world,particles);
      AgentSystem.drawAgentSprite(ctx,cvs,world);
      Game.FX.overlay(ctx,cvs,world,AgentSystem.agent);
      ctx.restore();
      ctx.save();
      Game.Challenges.finishFrame(ctx,w,h);
      ctx.restore();
    },
  };
})();
