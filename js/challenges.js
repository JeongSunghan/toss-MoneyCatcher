(() => {
  "use strict";
  const D = Game.DEBUFFS;
  const expenses = ["유튜브", "넷플릭스", "쿠팡와우", "통신비", "월세", "전세"];
  const active = type => Game.DebuffSystem.activeDebuffs.find(d =>
    d.type === type && Game.elapsedMs() - d.startTime < d.duration);
  function age(type) {
    const effect = active(type);
    return effect ? Game.elapsedMs() - effect.startTime : -1;
  }

  Game.Challenges = {
    get coffee() {
      const t = age(D.COFFEE_SHORTAGE);
      return t < 0 ? 0 : t < 4000 ? 1 : 2;
    },
    get protected() {
      return Game.BuffSystem.hasBuff(Game.BUFFS.LEAVE) ||
        Game.BuffSystem.hasBuff(Game.BUFFS.HALF) ||
        Game.elapsedMs() < Game.AgentSystem.agent.safeUntil;
    },
    get eyelids() {
      const t = age(D.OVERTIME_MODE);
      if (t < 0) return 0;
      const phase = t % 5000;
      // Slow close, 120 ms shut, then a quicker reopening.
      const k = Math.max(0, Math.min(1, (phase-1100)/1050, (2970-phase)/700));
      return k*k*(3-2*k);
    },
    disguise(d) {
      const t = age(D.FOMO_SYNDROME);
      if (t < 0 || ![Game.ITEM.TAX, Game.ITEM.DEBT].includes(d.type)) return null;
      const phase = (t + Math.round(d.x)*3) % 780;
      return { fake: phase >= 265, glitch: phase < 85 || Math.abs(phase-265) < 65 };
    },
    update(world, hit) {
      const bills = active(D.FIXED_EXPENSES);
      if (bills) {
        const t = Game.elapsedMs()-bills.startTime;
        const n = bills.count || 0;
        if (t >= 450+n*900) {
          const drops = Game.ItemSystem.drops;
          Game.ItemSystem.addDrop(world, Game.ITEM.EXPENSE);
          const drop = drops.at(-1);
          drop.title = expenses[n%expenses.length];
          // Avoid hiding an incoming cash drop behind a receipt.
          const free = [57,139,221,303].filter(x => !drops.some(other =>
            other !== drop && other.alive && other.x === x && other.y < 90));
          if (free.length) drop.x = free[Math.floor(Math.random()*free.length)];
          bills.count = n+1;
        }
      }
      const estate = active(D.REAL_ESTATE_BOOM);
      if (!estate) return;
      const t = Game.elapsedMs()-estate.startTime;
      const wave = Math.floor(t/3000);
      const ms = t%3000;
      const agent = Game.AgentSystem.agent;
      if (estate.tower?.wave !== wave) {
        estate.tower = { wave, x: Math.max(33, Math.min(world.w-33, agent.x)), struck: false };
      }
      const tower = estate.tower;
      tower.ms = ms;
      tower.height = Math.round(126*Math.max(0,Math.min(1,(ms-1100)/320,(2050-ms)/420)));
      if (tower.struck || ms > 1420 || world.h-tower.height > agent.y+agent.h/2 ||
          Math.abs(tower.x-agent.x) > 33+agent.w/2) return;
      tower.struck = true;
      if (this.protected || Game.ComboSystem.isFeverTime) return;
      const sign = Math.sign(agent.x-tower.x) || (agent.x < world.w/2 ? 1 : -1);
      agent.push = {at: Game.elapsedMs(), from: agent.x, to: agent.x+sign*86};
      agent.safeUntil = Game.elapsedMs()+500;
      hit();
    },
    draw(ctx, world) {
      const tower = active(D.REAL_ESTATE_BOOM)?.tower;
      if (!tower) return;
      ctx.save();
      ctx.translate(Math.round(tower.x)-33,world.h);
      if (tower.ms < 1100) {
        ctx.fillStyle = "#611e35";
        ctx.fillRect(0,-23,66,23);
        ctx.fillStyle = Game.FX.reduced || tower.ms%440 < 220 ? "#ffe367" : "#ffa876";
        for (let i=0;i<66;i+=11) ctx.fillRect(i,-5,7,5);
        ctx.font = "14px NeoDunggeunmo, monospace";
        ctx.textAlign = "center";
        ctx.fillText("▲ 위험",33,-9);
      } else if (tower.height) {
        ctx.translate(0,-tower.height);
        ctx.fillStyle = "#271c35";
        ctx.fillRect(0,0,66,132);
        ctx.fillStyle = "#ad4852";
        ctx.fillRect(3,5,60,126);
        ctx.fillStyle = "#ff9252";
        ctx.fillRect(0,0,66,5);
        for (let x=7;x<59;x+=14) {
          for (let y=13;y<128;y+=18) {
            ctx.fillStyle = (x+y)%3 ? "#43283d" : "#ffe699";
            ctx.fillRect(x,y,10,12);
          }
        }
      }
      ctx.restore();
    },
    finishFrame(ctx,w,h) {
      const coffee = this.coffee;
      if (coffee) {
        ctx.fillStyle = "#33243b";
        ctx.fillRect(w/2-58,8,116,23);
        ctx.fillStyle = "#ffe687";
        ctx.textAlign = "center";
        ctx.font = "14px NeoDunggeunmo, monospace";
        ctx.fillText(coffee === 1 ? "감속 → 반전 예정" : "← 좌우 반전 →",w/2,24);
      }
      const k = this.eyelids;
      if (!k) return;
      ctx.fillStyle = "#000";
      if (Game.FX.reduced) {
        ctx.globalAlpha = k*0.58;
        ctx.fillRect(0,0,w,h);
        return;
      }
      ctx.globalAlpha = k;
      ctx.fillRect(0,0,w,h);
      ctx.globalAlpha = 1;
      for (let x=0;x<w;x+=4) {
        const depth = Math.ceil(h*0.5*(k+0.32*k*(1-k)*(2*x/w-1)**2));
        ctx.fillRect(x,0,4,depth);
        ctx.fillRect(x,h-depth,4,depth);
      }
    }
  };
})();
