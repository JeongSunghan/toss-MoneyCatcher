(() => {
  "use strict";

  const palettes = [
    ["#68b7ef","#ffefbe","#7eaed0","#5d8fb8","#365579","#fff1a9"],
    ["#43bcd9","#e8fbd8","#7ab8be","#528fa4","#275465","#fffbc4"],
    ["#6868aa","#ffb477","#bb7b89","#985775","#502e56","#ffe2a5"],
    ["#101f48","#437da5","#28537c","#1e3b64","#102448","#95e4f9"],
    ["#735f9d","#ffce78","#b67980","#854e64","#472f50","#ffeb99"],
  ];
  const backgrounds = new Map();
  // 저해상도 배경 레이어를 스테이지별로 한 번만 그린다.
  function city(index, disk = true) {
    const key = index * 2 + Number(disk);
    if (backgrounds.has(key)) return backgrounds.get(key);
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
    if (index === 4) sky.addColorStop(0.64, "#ffaf78");
    sky.addColorStop(1, bottom);
    rect(sky, 0, 0, 180, 260);
    if (index === 3) {
      for (let i = 0; i < 46; i++) rect("#98cfea", i * 61 % 180, i * i * 19 % 160, 1, 1);
    }
    const radius = disk ? [10, 14, 19, 11, 25][index] : -1;
    for (let i = -radius; i <= radius; i++) {
      const w = Math.round(Math.sqrt(radius ** 2 - i ** 2));
      rect(index === 3 ? "#e3f5ed" : "#fff1b3", [139, 48, 54, 124, 118][index]-w, [57, 66, 154, 58, 148][index]+i, w*2, 1);
    }
    for (let i = 0; i < 5; i++) {
      const x = (i * 69 + 9) % 176 - 10;
      const y = 46 + i * 24;
      const color = index === 3 ? "#9ec7ff29" : "#fff6db77";
      rect(color,x,y,34,2);
      rect(color,x+6,y-3,21,3);
      rect(color,x+11,y-5,10,2);
    }
    if (index === 4) {
      // 산 능선과 송신탑
      for (let x=0; x<180; x+=2) {
        const y = 155 + 8*Math.sin(x/10) - 19*Math.cos((x-39)/19);
        rect("#b37381", x, y, 2, 90);
      }
      rect(road,38,86,1,42);
      rect(road,37,100,3,34);
      rect(road,36,116,5,34);
      rect(road,31,106,15,8);
      rect(road,33,104,11,12);
      rect(light,31,108,15,2);
      rect("#ffe7a2",37,85,3,3);
      for (const [x,y] of [[77,70],[156,113],[93,94],[23,61],[147,41]]) {
        rect(light,x-2,y,5,1);
        rect(light,x,y-2,1,5);
      }
    }
    for (let layer = 0; layer < 2; layer++) {
      let x = -2;
      for (let i = 0; x < 180; i++) {
        const n = (i * 71 + layer * 23 + index * 17) % 43;
        const w = 9 + n % 12;
        const y = 201 + 14 * layer - n - (index === 3 ? 14 : 0);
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
      rect("#3698b2",0,199,180,42);
      rect("#abdfd9",0,199,180,2);
      for (let i=0; i<66; i++) rect("#a9eddf99",i*41%180,203+i*7%33,3+i%8,1);
      rect(road,0,231,180,2);
      for (let x=3; x<180; x+=12) rect(road,x,232,2,9);
      for (const [x,y] of [[3,174],[25,194],[158,185],[178,166]]) {
        rect("#414955",x-2,y,5,241-y);
        rect("#1c685d",x-16,y-9,32,20);
        rect("#24876a",x-12,y-16,24,24);
        rect("#52b569",x-16,y-9,23,11);
        rect("#52b569",x-10,y-18,18,14);
        rect("#9cd974",x-9,y-18,11,5);
      }
    }
    if (index === 2) {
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
    backgrounds.set(key, image);
    return image;
  }

  const FADE_MS = 1200;
  let current = 0, previous = 0, changedAt = -Infinity;
  let interrupted = null;
  const labels = [];
  let impact = null;
  const pref = Game.StatsSystem.read("mc.reduced");
  Game.FX = {
    reduced: pref == null ? matchMedia("(prefers-reduced-motion: reduce)").matches : pref === "1",
    setReduced(on) {
      this.reduced = on;
      Game.StatsSystem.write("mc.reduced", on ? "1" : "0");
      document.documentElement.classList.toggle("less-fx", on);
    },
    reset() {
      labels.length = 0;
      impact = interrupted = null;
      current = previous = changedAt = 0;
    },
    get stage() { return Game.config.stages[current]; },
    setLevel(level) {
      const next = Game.config.stages.indexOf(Game.config.stageAt(level));
      if (next === current) return;
      const now = Game.elapsedMs();
      // 연속 레벨업 시 전환 도중의 화면에서 이어서 시작한다.
      if (previous !== current && now - changedAt < FADE_MS) {
        const frame = document.createElement("canvas");
        frame.width = 180;
        frame.height = 260;
        this.background(frame.getContext("2d"), { clientWidth: 180, clientHeight: 260 });
        interrupted = frame;
      } else {
        interrupted = null;
      }
      previous = current;
      current = next;
      changedAt = now;
    },
    label(x, y, text, color) {
      if (labels.length >= 5) labels.shift();
      labels.push({ x, y, text, color, at: Game.elapsedMs() });
    },
    background(ctx, cvs) {
      const t = (Game.elapsedMs() - changedAt) / FADE_MS;
      const i = current;
      ctx.save();
      const draw = (index, disk, alpha) => {
        ctx.globalAlpha = alpha;
        ctx.drawImage(index === previous && interrupted ? interrupted : city(index, disk), 0, 0, cvs.clientWidth, cvs.clientHeight);
      };
      if (previous !== current && t < 1) {
        // Fade the old sun out before showing the next sun or moon.
        const mix = t*t*(3-2*t);
        if (mix < 0.5) {
          draw(previous, true, 1);
          draw(previous, false, 2*mix);
          draw(i, false, mix);
        } else {
          draw(previous, false, 1);
          draw(i, false, 0.5);
          draw(i, true, 2*mix-1);
        }
      } else {
        draw(i, true, 1);
      }
      ctx.restore();
    },
    stageName(ctx, now, world) {
      const ms = now - changedAt;
      if (ms < 0 || ms >= 1700) return;
      const stage = this.stage;
      const right = world.w - 7, top = world.h - 25;
      ctx.save();
      ctx.globalAlpha = Math.min(1,ms/240,(1700-ms)/450);
      ctx.font = "14px NeoDunggeunmo, monospace";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#0b1e36df";
      const width = Math.ceil(ctx.measureText(stage.name).width) + 18;
      ctx.fillRect(right-width,top,width,21);
      ctx.fillStyle = "#ffdc75";
      ctx.fillRect(right-3,top,3,21);
      ctx.fillStyle = "#fff7e1";
      ctx.fillText(stage.name,right-11,top+11);
      ctx.restore();
    },
    block(insurance) {
      impact = { at:Game.elapsedMs(), insurance };
    },
    barrier(ctx, agent) {
      const now = Game.elapsedMs();
      const {LEAVE, HALF, INSURANCE} = Game.BUFFS;
      const has = type => Game.BuffSystem.hasBuff(type);
      const full = has(LEAVE), half = has(HALF), insured = has(INSURANCE);
      const burst = impact ? (now-impact.at)/300 : 1;
      if (!full && !half && !insured && burst >= 1) return;
      const color = full ? "#ffdb53" : half ? "#79dfff" : "#52ffbe";
      const phase = this.reduced ? 0 : now/1000;
      ctx.save();
      ctx.translate(Math.round(agent.x), Math.round(agent.y)-3);
      if (full || half || insured) {
        // A stepped dome for timed immunity and a pointed crest for single-use insurance.
        const crest = !full && !half;
        const edge = crest
          ? [[0,-42],[10,-42],[10,-39],[20,-39],[20,-36],[32,-36],[32,10],[28,10],[28,20],[22,20],[22,27],[15,27],[15,34],[8,34],[8,39],[0,39]]
          : [[0,-42],[14,-42],[14,-38],[22,-38],[22,-32],[28,-32],[28,-24],[33,-24],[33,-12],[36,-12],[36,12],[33,12],[33,24],[28,24],[28,32],[22,32],[22,38],[14,38],[14,42],[0,42]];
        ctx.beginPath();
        for (const [x,y] of edge) ctx.lineTo(x,y);
        for (let i=edge.length-1;i>=0;i--) ctx.lineTo(-edge[i][0],edge[i][1]);
        ctx.closePath();
        ctx.fillStyle = color+"24";
        ctx.fill();
        ctx.strokeStyle = "#122845";
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = color;
        ctx.stroke();
        const star = (x,y,bright) => {
          ctx.fillStyle = bright ? "#fffbe1" : color;
          ctx.fillRect(x-1,y-5,3,11);
          ctx.fillRect(x-5,y-1,11,3);
        };
        if (!crest) {
          const count = full ? 4 : 2;
          for (let i=0;i<count;i++) {
            const a = phase*2.4 + i*2*Math.PI/count;
            star(Math.round(33*Math.cos(a)),Math.round(40*Math.sin(a)),i%2===0);
          }
        }
        if (insured) {
          // The insurance badge stays visible when a leave buff takes priority.
          ctx.fillStyle = "#10394a";
          ctx.fillRect(-9,-47,18,13);
          ctx.fillRect(-6,-34,12,3);
          ctx.fillRect(-3,-31,6,3);
          ctx.fillStyle = "#52ffbe";
          ctx.fillRect(-6,-44,12,8);
          ctx.fillRect(-3,-36,6,3);
          ctx.fillStyle = "#15544c";
          ctx.fillRect(-1,-43,2,8);
          ctx.fillRect(-4,-40,8,2);
        }
      }
      if (burst < 1 && !this.reduced) {
        ctx.globalAlpha = 1-burst;
        ctx.fillStyle = impact.insurance ? "#52ffbe" : "#fff8bd";
        for (let i=0;i<12;i++) {
          const a = i*Math.PI/6;
          ctx.fillRect(Math.round(Math.cos(a)*(31+burst*19))-2,
            Math.round(Math.sin(a)*(36+burst*14))-2,4,4);
        }
      }
      ctx.restore();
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
      this.stageName(ctx, now, world);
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
        const margin = Math.max(51, ctx.measureText(l.text).width/2+5);
        const x = Math.min(world.w-margin,Math.max(margin,l.x));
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
