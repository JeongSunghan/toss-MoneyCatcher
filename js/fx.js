(() => {
  "use strict";

  const palettes = [
    ["#68b7ef","#ffefbe","#7eaed0","#5d8fb8","#365579","#fff1a9"],
    ["#6868aa","#ffb477","#bb7b89","#985775","#502e56","#ffe2a5"],
    ["#101f48","#437da5","#28537c","#1e3b64","#102448","#95e4f9"],
  ];
  const backgrounds = new Map();
  // 저해상도 배경 레이어를 스테이지별로 한 번만 그린다.
  function city(index) {
    if (backgrounds.has(index)) return backgrounds.get(index);
    const image = document.createElement("canvas");
    image.width = 180;
    image.height = 260;
    const ctx = image.getContext("2d");
    const [top, bottom, far, near, road, light] = palettes[index];
    function rect(color, x, y, w, h) {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), w, h);
    }
    const sky = ctx.createLinearGradient(0, 0, 0, 218);
    sky.addColorStop(0, top);
    sky.addColorStop(1, bottom);
    rect(sky, 0, 0, 180, 260);
    if (index === 2) {
      for (let i = 0; i < 46; i++) rect("#98cfea", i * 61 % 180, i * i * 19 % 160, 1, 1);
    }
    const radius = [10, 19, 11][index];
    for (let i = -radius; i <= radius; i++) {
      const w = Math.round(Math.sqrt(radius ** 2 - i ** 2));
      rect(index === 2 ? "#e3f5ed" : "#fff1b3", [139, 54, 124][index]-w, [57, 154, 58][index]+i, w*2, 1);
    }
    for (let i = 0; i < 5; i++) {
      const x = (i * 69 + 9) % 176 - 10;
      const y = 46 + i * 24;
      const color = index === 2 ? "#9ec7ff29" : "#fff6db77";
      rect(color,x,y,34,2);
      rect(color,x+6,y-3,21,3);
      rect(color,x+11,y-5,10,2);
    }
    for (let layer = 0; layer < 2; layer++) {
      let x = -2;
      for (let i = 0; x < 180; i++) {
        const n = (i * 71 + layer * 23 + index * 17) % 43;
        const w = 9 + n % 12;
        const y = 201 + 14 * layer - n - (index === 2 ? 14 : 0);
        const color = layer ? near : far;
        rect(color,x,y,w,245-y);
        rect(color,x+3,y-3,w-7,3);
        if (i%3 === 0) rect(color,x+5,y-10,1,8);
        if (layer) {
          for (let u = x+2; u < x+w-2; u+=4) {
            for (let v = y+4; v < 219; v+=6) {
              rect((u+v+i)%5 === 0 ? light : "#ffffff20", u,v,2,2);
            }
          }
        }
        x += w+1;
      }
    }
    if (index === 1) {
      rect("#d7827b",0,211,180,30);
      for (let x=0; x<180; x++) {
        const y = 202 - Math.round(42 * Math.pow(((x+49)%94-47)/47,2));
        rect(road,x,y,1,2);
        if (x%8 === 0) rect(road,x,y,1,216-y);
      }
      for (const x of [42,136]) rect(road,x,153,6,91);
      rect(road,0,215,180,4);
      for (let i=0;i<28;i++) rect("#ffd79990",i*41%180,220+i*7%19,6,1);
    }
    rect(road,0,241,180,19);
    rect(light,0,241,180,1);
    rect("#ffffff30",0,244,180,3);
    for (let x=2; x<180; x+=16) rect("#ffffff60",x,253,8,1);
    backgrounds.set(index, image);
    return image;
  }

  const labels = [];
  const pref = Game.StatsSystem.read("mc.reduced");
  Game.FX = {
    reduced: pref == null ? matchMedia("(prefers-reduced-motion: reduce)").matches : pref === "1",
    setReduced(on) {
      this.reduced = on;
      Game.StatsSystem.write("mc.reduced", on ? "1" : "0");
      document.documentElement.classList.toggle("less-fx", on);
    },
    reset() { labels.length = 0; },
    label(x, y, text, color) {
      if (labels.length >= 5) labels.shift();
      labels.push({ x, y, text, color, at: Game.elapsedMs() });
    },
    background(ctx, cvs) {
      const stage = Game.config.stageAt(Game.elapsedMs());
      const i = Game.config.stages.indexOf(stage);
      ctx.drawImage(city(i), 0, 0, cvs.clientWidth, cvs.clientHeight);
    },
    warning(ctx, world, d) {
      const s = world.scale;
      ctx.save();
      ctx.translate(ctx.canvas.clientWidth/2 + (d.x - world.w/2)*s,
        ctx.canvas.clientHeight/2 + (d.y - world.h/2)*s);
      ctx.scale(s,s);
      ctx.fillStyle = "#681530";
      ctx.fillRect(-9,-36,18,14);
      ctx.fillStyle = "#fff2b0";
      ctx.fillRect(-2,-34,4,6);
      ctx.fillRect(-2,-27,4,3);
      ctx.restore();
    },
    overlay(ctx, cvs, world, agent) {
      const now = Game.elapsedMs();
      const w = cvs.clientWidth, h = cvs.clientHeight, s = world.scale;
      const stock = Game.BuffSystem.stockBoomActive;
      const fever = Game.ComboSystem.isFeverTime;
      ctx.save();
      if (stock || fever) {
        ctx.fillStyle = fever ? "#ffdb52" : "#60ffd3";
        const offset = this.reduced ? 0 : Math.floor(now/48)%18;
        for (let y = offset; y < h; y+=18) {
          ctx.fillRect(0,y,4,11);
          ctx.fillRect(w-4,y,4,11);
        }
        ctx.fillStyle = "#142442";
        ctx.fillRect(w/2-40,h-24,80,22);
        ctx.textAlign = "center";
        ctx.font = "14px NeoDunggeunmo, monospace";
        ctx.fillStyle = fever ? "#ffdb52" : "#60ffd3";
        ctx.fillText(fever ? "FEVER ×2" : "5만원권", w/2,h-8);
      }
      ctx.translate((w-world.w*s)/2,(h-world.h*s)/2);
      ctx.scale(s,s);
      if (Game.BuffSystem.hasBuff(Game.BUFFS.INSURANCE)) {
        ctx.strokeStyle = "#66ffdf";
        ctx.lineWidth = 3;
        ctx.strokeRect(agent.x-24,agent.y-41,48,76);
      }
      ctx.textAlign = "center";
      ctx.font = "bold 15px NeoDunggeunmo, monospace";
      ctx.lineWidth = 4;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#12233c";
      const occupied = [];
      for (let i=labels.length-1; i>=0; i--) {
        const l = labels[i];
        const age = (now-l.at)/540;
        if (age >= 1) { labels.splice(i,1); continue; }
        const x = Math.min(309,Math.max(51,l.x));
        let y = Math.min(l.y-23,405) - (this.reduced ? 0 : Math.round(age*30));
        for (const pos of occupied) {
          if (Math.abs(x-pos.x) < 92 && Math.abs(y-pos.y) < 20) y = pos.y-20;
        }
        occupied.push({x,y});
        ctx.globalAlpha = Math.min(1,(1-age)*4);
        ctx.fillStyle = l.color;
        ctx.strokeText(l.text,x,y);
        ctx.fillText(l.text,x,y);
      }
      ctx.restore();
    },
  };
  document.documentElement.classList.toggle("less-fx", Game.FX.reduced);
})();
