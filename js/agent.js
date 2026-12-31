(function() {
  "use strict";

  window.Game = window.Game || {};
  
  Game.AgentSystem = {
    agent: {
      x: Game.config.WORLD_WIDTH / 2,
      y: Game.config.WORLD_HEIGHT - 58,
      w: 76,
      h: 32,
      vx: 0,
      face: 1,
    },
    
    init(world) {
      this.agent.x = world.w / 2;
      this.agent.y = world.h - 58;
      this.agent.vx = 0;
      this.agent.face = 1;
    },
    
    updatePosition(input, world, multiplier, dt) {
      const agent = this.agent;
      const before = agent.x;
      const frames = dt * 60 / 1000;
      if (input.mouseTargetX !== null) {
        const follow = 1 - Math.pow(0.15, frames * multiplier);
        agent.x += (input.mouseTargetX - agent.x) * follow;
      } else {
        agent.x += input.direction() * Game.config.KEYBOARD_SPEED * multiplier * dt / 1000;
      }
      agent.x = Math.max(agent.w / 2, Math.min(world.w - agent.w / 2, agent.x));
      agent.vx = dt > 0 ? (agent.x - before) / frames : 0;
      if (Math.abs(agent.vx) > 0.1) agent.face = Math.sign(agent.vx);
    },

    hitAgent(c) {
      const agent = this.agent;
      const rx = agent.x - agent.w / 2;
      const ry = agent.y - agent.h / 2;
      const rw = agent.w;
      const rh = agent.h;
      
      const nx = Math.max(rx, Math.min(c.x, rx + rw));
      const ny = Math.max(ry, Math.min(c.y, ry + rh));
      const dx = c.x - nx;
      const dy = c.y - ny;
      
      const adjustedRadius = c.r * 1.2;
      return dx * dx + dy * dy <= adjustedRadius * adjustedRadius;
    },
    
    /**
     * 외부 이미지 없이 픽셀 캐릭터를 그립니다.
     * @param {CanvasRenderingContext2D} ctx - 캔버스 컨텍스트
     * @param {number} x - 렌더링 X 좌표
     * @param {number} y - 렌더링 Y 좌표
     * @param {number} size - 캐릭터 크기
     * @param {number} frame - 애니메이션 프레임
     * @param {boolean} isRunning - 달리기 여부
     * @param {number} faceDir - 방향 (1: 오른쪽, -1: 왼쪽)
     */
    drawPixelAgent(ctx, x, y, size, frame, isRunning, faceDir) {
      ctx.save();
      ctx.translate(x, y);
    
      // 캐릭터 색상 팔레트
      const cat = Game.Hub.cat;
      const colors = {
        skin: cat ? "#f4ba67" : "#FFDBAC",
        hair: cat ? "#b66535" : "#353247",
        suit: {navy:"#14213d", mint:"#008577", gold:"#e4a220"}[Game.Hub.suit],
        shirt: "#FFFFFF",
        tie: "#8B0000",
        shoe: "#2C2C2C",
        eye: "#000000",
      };
      
      const scale = size / 64;
      
      // 애니메이션 효과 계산
      const bounceY = isRunning 
        ? Math.abs(Math.sin(frame * Math.PI / 2)) * 1.5 * scale
        : Math.sin(frame * Math.PI) * 1 * scale;
      const legOffset = isRunning ? Math.sin(frame * Math.PI / 2) * 2 * scale : 0;
      const armSwing = isRunning ? Math.sin(frame * Math.PI / 2) * 5 * scale : 0;
      
      ctx.translate(0, bounceY);
      
      // 방향에 따라 좌우 반전
      if (faceDir < 0) ctx.scale(-1, 1);
      
      // 그림자
      ctx.fillStyle = "rgba(0, 0, 0, 0.2)";
      ctx.beginPath();
      ctx.ellipse(0, 30 * scale, 14 * scale, 5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      
      // 다리 (정장 바지)
      const leftLegX = -6 * scale + legOffset;
      const rightLegX = 6 * scale - legOffset;
      ctx.fillStyle = colors.suit;
      ctx.fillRect(leftLegX - 2 * scale, 18 * scale, 4 * scale, 12 * scale);
      ctx.fillRect(rightLegX - 2 * scale, 18 * scale, 4 * scale, 12 * scale);
      
      // 발 (구두)
      ctx.fillStyle = colors.shoe;
      ctx.fillRect(leftLegX - 3 * scale, 28 * scale, 6 * scale, 3 * scale);
      ctx.fillRect(rightLegX - 3 * scale, 28 * scale, 6 * scale, 3 * scale);
      
      // 몸통 (정장 재킷)
      ctx.fillStyle = colors.suit;
      ctx.fillRect(-8 * scale, 2 * scale, 16 * scale, 18 * scale);
      
      // 셔츠 (V넥)
      ctx.fillStyle = colors.shirt;
      ctx.beginPath();
      ctx.moveTo(0, 4 * scale);
      ctx.lineTo(-4 * scale, 8 * scale);
      ctx.lineTo(-3 * scale, 10 * scale);
      ctx.lineTo(0, 6 * scale);
      ctx.lineTo(3 * scale, 10 * scale);
      ctx.lineTo(4 * scale, 8 * scale);
      ctx.closePath();
      ctx.fill();
      
      // 넥타이
      ctx.fillStyle = colors.tie;
      ctx.fillRect(-1 * scale, 6 * scale, 2 * scale, 12 * scale);
      ctx.beginPath();
      ctx.moveTo(-1 * scale, 18 * scale);
      ctx.lineTo(-2 * scale, 20 * scale);
      ctx.lineTo(2 * scale, 20 * scale);
      ctx.lineTo(1 * scale, 18 * scale);
      ctx.closePath();
      ctx.fill();
      
      // 팔 (재킷 소매)
      ctx.fillStyle = colors.suit;
      ctx.fillRect(-10 * scale + armSwing, 4 * scale, 4 * scale, 10 * scale);
      ctx.fillRect(6 * scale - armSwing, 4 * scale, 4 * scale, 10 * scale);
      
      // 손
      ctx.fillStyle = colors.skin;
      ctx.fillRect(-10 * scale + armSwing, 12 * scale, 4 * scale, 3 * scale);
      ctx.fillRect(6 * scale - armSwing, 12 * scale, 4 * scale, 3 * scale);
      
      // 머리
      ctx.fillStyle = colors.hair;
      ctx.fillRect(-8 * scale, -18 * scale, 16 * scale, 6 * scale);
      
      // 얼굴
      ctx.fillStyle = colors.skin;
      ctx.fillRect(-8 * scale, -12 * scale, 16 * scale, 14 * scale);
      
      if (cat) {
        const pixel = (x,y,w,h,c) => {
          ctx.fillStyle = c;
          ctx.fillRect(x*scale,y*scale,w*scale,h*scale);
        };
        for (const x of [-8,3]) {
          pixel(x,-22,5,5,colors.hair);
          pixel(x+1,-21,3,3,"#ffb19c");
        }
        pixel(-2,-16,4,5,colors.skin);
        pixel(-1,-6,2,2,"#70392f");
        pixel(-11,-5,5,1,"#49303c");
        pixel(6,-5,5,1,"#49303c");
        pixel(-11,-2,5,1,"#49303c");
        pixel(6,-2,5,1,"#49303c");
        pixel(-14,11,6,3,colors.hair);
        pixel(-15,6,3,7,colors.hair);
      }

      // 눈 (깜빡임 효과)
      const blink = frame % 20 < 18 || isRunning;
      if (blink) {
        ctx.fillStyle = colors.eye;
        ctx.fillRect(-6 * scale, -10 * scale, 2 * scale, 2 * scale);
        ctx.fillRect(4 * scale, -10 * scale, 2 * scale, 2 * scale);
      } else {
        ctx.strokeStyle = colors.eye;
        ctx.lineWidth = 1 * scale;
        ctx.beginPath();
        ctx.moveTo(-6 * scale, -9 * scale);
        ctx.lineTo(-4 * scale, -9 * scale);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(4 * scale, -9 * scale);
        ctx.lineTo(6 * scale, -9 * scale);
        ctx.stroke();
      }
      
      // 입
      ctx.strokeStyle = colors.eye;
      ctx.lineWidth = 1 * scale;
      ctx.beginPath();
      ctx.moveTo(-2 * scale, -4 * scale);
      ctx.lineTo(2 * scale, -4 * scale);
      ctx.stroke();
      ctx.restore();
    },
    
    drawAgentSprite(ctx, cvs, world) {
      const agent = this.agent;
      const moving = Math.abs(agent.vx) > 0.15;
      const frame = Math.floor(Game.elapsedMs() * (moving ? 12 : 4) / 1000) % (moving ? 4 : 2);

      // 월드 좌표를 화면 좌표로 변환
      const displayWidth = cvs.clientWidth;
      const displayHeight = cvs.clientHeight;
      const s = world.scale;
      const ox = (displayWidth - world.w * s) / 2;
      const oy = (displayHeight - world.h * s) / 2;
      const px = ox + agent.x * s;
      const py = oy + agent.y * s;
      const dw = 80 * s;

      ctx.save();
      // 모바일 최적화: 그림자 효과 줄이기
      const isMobile = window.innerWidth <= 768;
      if (!isMobile) {
        ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;
      }
      
      this.drawPixelAgent(ctx, px, py - 8 * s, dw, frame, moving, agent.face);
      ctx.restore();
    },
  };
  
  console.log("[Agent] 캐릭터 시스템 로드 완료");
})();

