/**
 * game.js - 메인 게임 루프 및 초기화
 */
(() => {
  "use strict";

  // 배포 환경 설정
  const PRODUCTION_URL = document.querySelector('link[rel="canonical"]').href;
  // Web Analytics가 설정된 운영 도메인에서만 익명 이벤트를 추가한다.
  function track(name) {
    if (location.origin === new URL(PRODUCTION_URL).origin && typeof window.va === "function") {
      try {
        window.va("event", { name });
      } catch {
        // 분석 도구 장애가 게임 시작과 결과 저장에 영향을 주지 않는다.
      }
    }
  }
  const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const { WORLD_WIDTH, WORLD_HEIGHT, MAX_HEARTS } = Game.config;

  const cvs = document.getElementById("game");
  const ctx = cvs.getContext("2d");
  const world = { w: WORLD_WIDTH, h: WORLD_HEIGHT, scale: 1, shakeT: 0, shakeAmp: 0 };

  let fallbackGradient = null;
  let fallbackGradientHeight = 0;

  const isMobileDevice = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth <= 768;
  // 주소창이나 브라우저 UI가 포커스를 가져가도 모바일 게임은 계속한다.
  const touchLayout = matchMedia("(pointer: coarse)").matches ||
    (navigator.maxTouchPoints > 0 && (isMobileDevice || /Macintosh/.test(navigator.userAgent)));
  function lockTouchScroll(locked) {
    document.documentElement.classList.toggle("touch-play", touchLayout && locked);
  }

  const performanceMode = {
    isMobile: isMobileDevice,
    maxDpr: isMobileDevice ? 1.5 : 2,
    enableShadows: !isMobileDevice,
    maxParticles: isMobileDevice ? 80 : 150
  };
  window.Game = window.Game || {};
  window.Game.performanceMode = performanceMode;

  function resize() {
    const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, performanceMode.maxDpr));
    const displayWidth = cvs.clientWidth || WORLD_WIDTH;
    const displayHeight = cvs.clientHeight || WORLD_HEIGHT;
    
    const actualWidth = Math.floor(displayWidth * dpr);
    const actualHeight = Math.floor(displayHeight * dpr);
    
    if (cvs.width !== actualWidth || cvs.height !== actualHeight) {
      cvs.width = actualWidth;
      cvs.height = actualHeight;
    }
    
    world.scale = Math.min(displayWidth / world.w, displayHeight / world.h);
    ctx.imageSmoothingEnabled = false;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  
  function syncSidebarHeight() {
    const elSidebar = document.getElementById("sidebar");
    if (elSidebar && cvs) {
      const canvasRect = cvs.getBoundingClientRect();
      const canvasHeight = canvasRect.height;
      if (canvasHeight > 0) {
        elSidebar.style.height = `${canvasHeight}px`;
        elSidebar.style.maxHeight = `${canvasHeight}px`;
        elSidebar.style.minHeight = `${canvasHeight}px`;
      }
    }
  }
  
  resize();
  setTimeout(() => syncSidebarHeight(), 100);
  window.addEventListener("resize", () => {
    resize();
    setTimeout(syncSidebarHeight, 50);
    updateMobileHeaderVisibility(); // 모바일 헤드바 표시/숨김 업데이트
  }, { passive: true });
  window.addEventListener("orientationchange", () => {
    setTimeout(() => {
      resize();
      syncSidebarHeight();
      updateMobileHeaderVisibility(); // 모바일 헤드바 표시/숨김 업데이트
    }, 100);
  }, { passive: true });
  if (document.readyState === "loading") {
    window.addEventListener("load", () => {
      setTimeout(() => {
        resize();
        syncSidebarHeight();
      }, 100);
    }, { once: true });
  } else {
    setTimeout(() => {
      resize();
      syncSidebarHeight();
    }, 100);
  }
  
  // ============================================
  // DOM 요소 참조
  // ============================================
  const $ = (id) => document.getElementById(id);
  const elScore = $("score"),
    elCombo = $("combo"),
    elLevel = $("level"),
    elHi = $("hi"),
    elHeartsCount = $("hearts-count"),
    elDebuffText = $("debuff-text"),
    elDebuffDesc = $("debuff-desc"),
    elDebuffTimer = $("debuff-timer"),
    elDebuffNext = $("debuff-next"),
    buffsDisplay = $("buffs-display");
  // 모바일 헤드바 요소
  const mobileHeader = $("mobile-header"),
    mobileScore = $("mobile-score"),
    mobileCombo = $("mobile-combo"),
    mobileLevel = $("mobile-level"),
    mobileHi = $("mobile-hi"),
    mobileDebuffText = $("mobile-debuff-text");
  
  // 모바일 감지 함수
  function isMobile() {
    return window.innerWidth <= 768;
  }
  
  // 모바일 헤드바 표시/숨김
  function updateMobileHeaderVisibility() {
    if (mobileHeader) {
      mobileHeader.hidden = !isMobile();
    }
  }
  
  // 초기 모바일 헤드바 표시/숨김 설정
  updateMobileHeaderVisibility();
  const prologueOverlay = $("prologue-overlay"),
    overlay = $("overlay"),
    tutorialOverlay = $("tutorial-overlay"),
    ovTitle = $("ov-title"),
    ovSub = $("ov-sub"),
    ovStats = $("ov-stats"),
    btnStartPrologue = $("btn-start-prologue"),
    btnStart = $("btn-start"),
    btnTutorial = $("btn-tutorial"),
    btnCloseTutorial = $("btn-close-tutorial");
  const btnPause = $("btn-pause"),
    btnMute = $("btn-mute"),
    btnShare = $("btn-share");
  const banner = $("banner"),
    fill = $("combo-fill"),
    multEl = $("combo-mult");
  const btnTutorialPrev = $("btn-tutorial-prev"),
    btnTutorialNext = $("btn-tutorial-next"),
    tutorialPageIndicator = $("tutorial-page-indicator"),
    tutorialBuffs = $("tutorial-buffs");

  // ============================================
  // Asset 로딩
  // ============================================
  const IMG = {};
  const toLoad = {
    // 돈 에셋 (동전)
    cash10: "assets/money/coin_10.png",
    cash50: "assets/money/coin_50.png",
    cash100: "assets/money/coin_100.png",
    cash500: "assets/money/coin_500.png",
    // 돈 에셋 (지폐)
    cash1000: "assets/money/bill_1000.png",
    cash5000: "assets/money/bill_5000.png",
    cash10000: "assets/money/bill_10000.png",
    cash50000: "assets/money/bill_50000.png",
    // 기타 아이템
    tax: "assets/money/tax.png",
    debt: "assets/money/debt.png",
  };
  for (const k in toLoad) {
    const im = new Image();
    im.src = toLoad[k];
    IMG[k] = im;
  }

  // ============================================
  // 게임 설정 (모듈에서 가져오기)
  // ============================================
  const ITEM = window.Game?.ITEM || {};
  const SCORE = window.Game?.config?.SCORE || {};
  const COLOR = window.Game?.config?.COLOR || {};
  const LABEL = window.Game?.config?.LABEL || {};
  const MAX_LEVEL = window.Game?.config?.MAX_LEVEL || 10;
  const LEVEL_SCORE_INTERVAL = window.Game?.config?.LEVEL_SCORE_INTERVAL || 100;
  const LV = window.Game?.LEVELS || [];
  const DEBUFFS = window.Game?.DEBUFFS || {};
  const DEBUFF_INFO = window.Game?.DEBUFF_INFO || {};

  // ============================================
  // 모듈 시스템 참조
  // ============================================
  const DebuffSystem = window.Game?.DebuffSystem;
  const BuffSystem = window.Game?.BuffSystem;
  const ItemSystem = window.Game?.ItemSystem;
  const ComboSystem = window.Game?.ComboSystem;
  const AgentSystem = window.Game?.AgentSystem;
  const InputSystem = window.Game?.InputSystem;
  const RenderSystem = window.Game?.RenderSystem;
  const UISystem = window.Game?.UISystem;
  const BUFFS = window.Game?.BUFFS || {};

  // ============================================
  // 게임 상태
  // ============================================
  const playerStats = Game.StatsSystem.init();
  Game.Hub.init(playerStats);
  let highScore = playerStats.bestScore;

  // 방문과 시작은 중도 종료한 판도 포함한다. 완료 기록과 별도로 집계한다.
  function countEvent(key) {
    const count = Number(Game.StatsSystem.read(key));
    const next = Number.isSafeInteger(count) && count >= 0 ? count + 1 : 1;
    Game.StatsSystem.write(key, String(next));
    return next;
  }
  const visits = countEvent("mc.visits");
  let starts = 0;

  let phase = "menu"; // menu → countdown → playing ⇄ paused → over
  let muted = false;
  let levelIndex = 0;
  let score = 0;
  let hearts = MAX_HEARTS;
  let elapsed = 0;
  Game.elapsedMs = () => elapsed;

  let maxComboReached = 0;      // 최고 콤보
  let totalDebtAvoided = 0;     // 피한 빚 총액
  let itemsCollectedThisGame = {}; // 이번 게임에서 수집한 아이템
  
  // 관리자 모드
  let adminMode = {
    enabled: false,
    infiniteLives: false,
    scoreMultiplier: 1.0,
  };

  // 디버프 상태 (fallback)
  let activeDebuffs = [];
  let debuffNextTime = 0;
  let feverPausedDebuffNextTime = 0; // FEVER 타임 중 디버프 대기 타이머 일시정지용
  let meetingCallNextStop = 0;
  let meetingCallStopped = false;
  let subscriptionBombNextCharge = 0;
  let lockedScore = 0;

  // ============================================
  // 디버프 헬퍼 함수
  // ============================================
  function getActiveDebuffs() {
    return DebuffSystem ? DebuffSystem.activeDebuffs : activeDebuffs;
  }
  function setActiveDebuffs(arr) {
    if (DebuffSystem) DebuffSystem.activeDebuffs = arr;
    else activeDebuffs = arr;
  }
  function getDebuffNextTime() {
    return DebuffSystem ? DebuffSystem.debuffNextTime : debuffNextTime;
  }
  function setDebuffNextTime(time) {
    if (DebuffSystem) DebuffSystem.debuffNextTime = time;
    else debuffNextTime = time;
  }
  function getMeetingCallNextStop() {
    return DebuffSystem ? DebuffSystem.meetingCallNextStop : meetingCallNextStop;
  }
  function setMeetingCallNextStop(time) {
    if (DebuffSystem) DebuffSystem.meetingCallNextStop = time;
    else meetingCallNextStop = time;
  }
  function getMeetingCallStopped() {
    return DebuffSystem ? DebuffSystem.meetingCallStopped : meetingCallStopped;
  }
  function setMeetingCallStopped(stop) {
    if (DebuffSystem) DebuffSystem.meetingCallStopped = stop;
    else meetingCallStopped = stop;
  }
  function getSubscriptionBombNextCharge() {
    return DebuffSystem ? DebuffSystem.subscriptionBombNextCharge : subscriptionBombNextCharge;
  }
  function setSubscriptionBombNextCharge(time) {
    if (DebuffSystem) DebuffSystem.subscriptionBombNextCharge = time;
    else subscriptionBombNextCharge = time;
  }
  function getDebuffInterval(level) {
    if (DebuffSystem?.getDebuffInterval) return DebuffSystem.getDebuffInterval(level);
    if (level <= 3) return 45000;
    if (level <= 5) return 40000;
    return 30000;
  }
  function getMaxDebuffStack(level) {
    if (DebuffSystem?.getMaxDebuffStack) return DebuffSystem.getMaxDebuffStack(level);
    if (level <= 5) return 1;
    if (level <= 8) return 2;
    return 3;
  }
  function hasDebuff(debuffType) {
    if (DebuffSystem?.hasDebuff) return DebuffSystem.hasDebuff(debuffType);
    return getActiveDebuffs().some(d => d.type === debuffType);
  }

  // ============================================
  // 모듈 헬퍼 함수
  // ============================================
  function getAgent() {
    return AgentSystem?.agent || null;
  }
  function getDrops() {
    return ItemSystem?.drops || [];
  }
  function getParticles() {
    return ItemSystem?.particles || [];
  }
  function spawnOne() {
    if (ItemSystem?.spawnOne) {
      const currentLevel = levelIndex + 1; // levelIndex는 0-based이므로 +1
      ItemSystem.spawnOne(world, window.Game?.config, DebuffSystem, currentLevel);
    }
  }
  function spawnParticles(x, y, color, count = 8) {
    if (ItemSystem?.spawnParticles) {
      ItemSystem.spawnParticles(x, y, color, count);
    }
  }
  function hitAgent(c) {
    if (AgentSystem?.hitAgent) return AgentSystem.hitAgent(c);
    const agent = getAgent();
    if (!agent) return false;
    const rx = agent.x - agent.w / 2, ry = agent.y - agent.h / 2;
    const nx = Math.max(rx, Math.min(c.x, rx + agent.w));
    const ny = Math.max(ry, Math.min(c.y, ry + agent.h));
    const dx = c.x - nx, dy = c.y - ny;
    return dx * dx + dy * dy <= (c.r * 1.2) ** 2;
  }
  function getComboCount() {
    return ComboSystem?.comboCount || 0;
  }
  function isFeverTime() {
    return ComboSystem?.isFeverTime || false;
  }
  function getComboMultiplier(combo) {
    if (ComboSystem?.getComboMultiplier) return ComboSystem.getComboMultiplier(combo);
    if (combo >= 100) return 4;
    if (combo >= 75) return 3;
    if (combo >= 50) return 2.5;
    if (combo >= 25) return 2;
    if (combo >= 10) return 1.5;
    if (combo >= 5) return 1.2;
    return 1;
  }
  function resetCombo() {
    if (ComboSystem?.resetCombo) ComboSystem.resetCombo();
  }
  function updateComboUI() {
    if (ComboSystem?.updateComboUI) ComboSystem.updateComboUI(fill, multEl, DebuffSystem);
  }

  // ============================================
  // FX 함수
  // ============================================
  function vibrate(ms = 35) {
    try { navigator.vibrate?.(ms); } catch {}
  }
  function shake(amp = 6, ms = 180) {
    if (Game.FX.reduced) return;
    world.shakeAmp = amp * 0.4;
    world.shakeT = elapsed + ms;
  }
  function popBanner(text, ms = 1500, priority = 0) {
    if (UISystem?.popBanner) {
      UISystem.popBanner(banner, text, ms, priority);
    } else {
    banner.textContent = text;
    banner.hidden = false;
      setTimeout(() => { banner.hidden = true; }, ms);
    }
  }

  const playSound = Game.Sound.play;

  // ============================================
  // 게임 로직
  // ============================================
  function collect(type, item) {
    const base = SCORE[type] || 0;
    const currentLevel = levelIndex + 1; // levelIndex는 0-based이므로 +1

    // 아이템 수집 통계 카운트
    const statsKey = {
      [ITEM.BUFF_GOLDEN_TIME]: "earlyLeave",
      [ITEM.BUFF_MAGNET]: "magnet",
      [ITEM.BUFF_INSURANCE]: "insurance",
      [ITEM.BUFF_STOCK_BOOM]: "stockBoom",
    }[type] || type;
    itemsCollectedThisGame[statsKey] = (itemsCollectedThisGame[statsKey] || 0) + 1;

    // 버프 아이템 처리
    if (type === ITEM.BUFF_INSURANCE) {
      BuffSystem.activateBuff(BUFFS.INSURANCE, 8000);
      popBanner("안심 보험 · 8초 안에 세금이나 빚 1회 방어", 1400);
      playSound("sfx-catch");
      return;
    }
    if (type === ITEM.BUFF_GOLDEN_TIME) {
      // 조기퇴근: 생명력 회복/보너스 목숨
      const maxHearts = MAX_HEARTS;
      if (hearts < maxHearts) {
        hearts = Math.min(maxHearts, hearts + 2);
        updateHearts();
        popBanner("🏃 조기퇴근! 생명력 회복!", 2000);
      } else {
        hearts = Math.min(maxHearts + 1, hearts + 1); // 보너스 목숨 +1
        updateHearts();
        popBanner("🏃 조기퇴근! 보너스 목숨 +1!", 2000);
      }
      playSound("sfx-catch", 1.0);
      return;
    } else if (type === ITEM.BUFF_MAGNET) {
      if (BuffSystem) {
        BuffSystem.activateBuff(BUFFS.MAGNET, 5000); // 5초
        popBanner("🧲 자석! 5초간 +아이템 자동 수집", 2000);
        playSound("sfx-catch", 1.0);
      }
      return;
    } else if (type === ITEM.BUFF_STOCK_BOOM) {
      if (BuffSystem) {
        BuffSystem.activateBuff(BUFFS.STOCK_BOOM, 3500); // 3.5초
        popBanner("📈 미국 주식 떡상! 5만원권 폭풍!", 2000);
        playSound("sfx-catch", 1.0);
        
        // 화면에 떨어지고 있는 모든 현금 아이템을 5만원으로 변경
        const currentDrops = getDrops();
        for (let i = 0; i < currentDrops.length; i++) {
          const d = currentDrops[i];
          if (d && d.alive) {
            // 현금 아이템인 경우 (세금/빚 제외)
            if (d.type.startsWith("cash")) {
              d.type = ITEM.CASH50000; // 모든 현금을 5만원으로 변경
            }
          }
        }
      }
      return;
    }
    
    if (type === ITEM.TAX || type === ITEM.DEBT) {
      if (BuffSystem.consume(BUFFS.INSURANCE)) {
        Game.FX.label(item.x, item.y, "방어!", "#94fff0");
        playSound("sfx-catch");
        return;
      }
      if (ComboSystem?.comboCount > 0) {
        resetCombo();
        popBanner("콤보 초기화!");
      }
      
      // 레벨별 퍼센트 차감 계산
      let percentDeduction = 0;
      if (type === ITEM.TAX) {
        // 세금: 레벨별 현재 금액의 % 차감
        if (currentLevel <= 2) percentDeduction = 0.03;      // 3%
        else if (currentLevel <= 5) percentDeduction = 0.07; // 7%
        else if (currentLevel <= 8) percentDeduction = 0.12; // 12%
        else percentDeduction = 0.25;                         // 25%
      } else if (type === ITEM.DEBT) {
        // 빚: 레벨별 현재 금액의 % 차감
        if (currentLevel <= 2) percentDeduction = 0.01;       // 1%
        else if (currentLevel <= 5) percentDeduction = 0.03;  // 3%
        else if (currentLevel <= 8) percentDeduction = 0.05;  // 5%
        else percentDeduction = 0.10;                        // 10%
      }
      
      // FEVER 타임: 세금/빚 차감 무시
      let itemScore = 0;
      if (!isFeverTime()) {
        itemScore = Math.floor(score * percentDeduction);
        
        // 금리 인상: 빚 아이템 차감 2배
        if (type === ITEM.DEBT && hasDebuff(DEBUFFS.INTEREST_RATE_UP)) {
          itemScore *= 2.0;
        }
        
        // 관리자 모드: 점수 배수 적용
        if (adminMode.enabled) {
          itemScore *= adminMode.scoreMultiplier;
        }
      }
      
      Game.FX.label(item.x, item.y, itemScore ? "-" + itemScore.toLocaleString("ko-KR") : "차감 0", "#ffaaa2");
      score = Math.max(0, score - itemScore); // 점수는 0 이하로 내려가지 않음
      vibrate(40);
      shake(8, 200);
      playSound("sfx-penalty", 1.0); // TAX/DEBT 수집 사운드 (볼륨 최대)
    } else {
      // + 아이템 수집
      if (ComboSystem?.incrementCombo) {
        const feverTriggered = ComboSystem.incrementCombo(DebuffSystem);
        if (feverTriggered) {
          // FEVER 타임 시작: 모든 디버프 해제 및 디버프 대기 타이머 일시정지
          const currentNextTime = getDebuffNextTime();
          if (currentNextTime > 0) {
            const remainingTime = currentNextTime - elapsed;
            if (remainingTime > 0) {
              feverPausedDebuffNextTime = remainingTime; // 남은 시간 저장
            }
          }
          setActiveDebuffs([]); // 모든 디버프 해제
          setDebuffNextTime(0); // 디버프 대기 타이머 정지
          popBanner(`FEVER TIME!🔥\n(${ComboSystem.comboCount} 콤보)`);
          playSound("sfx-combo", 0.8); // FEVER 타임 발동 사운드 (25, 50, 75, 100 콤보)

          // 콤보 달성 특수 파티클 효과 (캐릭터 위치에서 생성)
          if (ItemSystem?.spawnComboParticles) {
            const agent = getAgent();
            if (agent) {
              ItemSystem.spawnComboParticles(agent.x, agent.y, ComboSystem.comboCount);
            }
          }
        }
      }
      
      const comboCount = getComboCount();
      // 최고 콤보 업데이트
      if (comboCount > maxComboReached) {
        maxComboReached = comboCount;
      }
      const mult = getComboMultiplier(comboCount);
      let itemScore = base;
      
      // 연봉동결 디버프: 획득 점수가 없어짐 (0원)
      if (hasDebuff(DEBUFFS.SALARY_FREEZE)) {
        itemScore = 0;
      } else {
        if (ItemSystem?.calculateScore) {
          itemScore = ItemSystem.calculateScore(type, comboCount, isFeverTime(), DebuffSystem, adminMode, mult);
        } else {
          let scoreMult = mult;
          if (hasDebuff(DEBUFFS.KOSPI_DOWN)) scoreMult *= 0.5;
          if (hasDebuff(DEBUFFS.SAVING_OBSESSION)) scoreMult *= 0.7;
          // FEVER 타임: 현금을 2배로 획득
          if (isFeverTime()) scoreMult *= 2.0;
          // 조기퇴근 버프는 점수 배수 없음 (생명력 회복만)
          if (adminMode.enabled) scoreMult *= adminMode.scoreMultiplier;
          itemScore = Math.floor(itemScore * scoreMult);
        }
      }
      
      score += itemScore;
      Game.FX.label(item.x, item.y, "+" + itemScore.toLocaleString("ko-KR"), "#ffec84");
      playSound("sfx-catch", 1.0); // + 아이템 수집 사운드 (볼륨 최대)
      checkLevelUp();
    }
  }
  
  function checkLevelUp() {
    // 레벨별 다른 간격을 적용하여 레벨 계산
    const getLevelScoreInterval = window.Game?.config?.getLevelScoreInterval;
    const calculateLevelFromScore = window.Game?.config?.calculateLevelFromScore;
    
    let newLevel;
    if (calculateLevelFromScore) {
      // 레벨별 간격을 적용한 계산 함수 사용
      newLevel = calculateLevelFromScore(score);
    } else if (getLevelScoreInterval) {
      // 레벨별 간격 함수가 있으면 누적 점수로 계산
      let currentScore = 0;
      newLevel = 0;
      for (let i = 1; i <= MAX_LEVEL; i++) {
        const interval = getLevelScoreInterval(i);
        currentScore += interval;
        if (score >= currentScore) {
          newLevel = i;
        } else {
          break;
        }
      }
      newLevel = Math.min(MAX_LEVEL - 1, newLevel);
    } else {
      // 폴백: 기본 간격 사용
      newLevel = Math.min(MAX_LEVEL - 1, Math.floor(score / LEVEL_SCORE_INTERVAL));
    }
    if (newLevel > levelIndex) {
      levelIndex = newLevel;
      popBanner(`레벨 업! LV ${LV[levelIndex]?.id || levelIndex + 1} 🎉`);
      playSound("sfx-clear", 0.8); // 레벨업 사운드

      // 레벨업 플래시 효과
      if (!Game.FX.reduced && Game.UISystem?.triggerLevelUpFlash) {
        Game.UISystem.triggerLevelUpFlash();
      }
      
      if (levelIndex >= 1 && !isFeverTime()) {
        const maxStack = getMaxDebuffStack(levelIndex + 1);
        const currentDebuffs = getActiveDebuffs();
        if (currentDebuffs.length < maxStack) {
          activateRandomDebuff();
        }
        if (levelIndex === 3 || levelIndex === 5 || levelIndex === 8) {
          if (hearts < MAX_HEARTS) hearts++;
          popBanner(`생명 회복! ❤️ (${hearts}개)`);
        }
      }
      
      if (levelIndex >= 1 && !isFeverTime()) {
        setDebuffNextTime(elapsed + getDebuffInterval(levelIndex + 1));
      }
    }
  }
  
  function activateRandomDebuff() {
    // FEVER 타임 중에는 디버프 생성 안 함
    if (isFeverTime()) return;
    const late = [DEBUFFS.PANIC_SELL, DEBUFFS.MEETING_CALL, DEBUFFS.FOMO_SYNDROME];
    const debuffTypes = Object.values(DEBUFFS).filter(type => levelIndex >= 3 || !late.includes(type));
    const currentDebuffs = getActiveDebuffs();
    const availableDebuffs = debuffTypes.filter(type => 
      !currentDebuffs.some(d => d.type === type)
    );
    
    if (availableDebuffs.length === 0) return;
    
    const debuffType = availableDebuffs[Math.floor(Math.random() * availableDebuffs.length)];
    const debuffInfo = DEBUFF_INFO[debuffType];
    if (!debuffInfo) return;
    
    const newDebuff = {
      type: debuffType,
      startTime: elapsed,
      duration: debuffInfo.duration,
    };
    const debuffs = getActiveDebuffs();
    debuffs.push(newDebuff);
    setActiveDebuffs(debuffs);
    
    
    // FEVER 타임 중에는 디버프 팝업 표시 안 함
    if (!isFeverTime()) {
      popBanner(`${debuffInfo.name} 발생!\n${debuffInfo.desc}`, 4000, 1);
    }
  }
  
  function updateDebuff() {
    const now = elapsed;
    const currentDebuffs = getActiveDebuffs();
    
    setActiveDebuffs(currentDebuffs.filter(d => now - d.startTime < d.duration));
    if (levelIndex >= 1) {
      const maxStack = getMaxDebuffStack(levelIndex + 1);
      const nextTime = getDebuffNextTime();
      const currentDebuffsAfterFilter = getActiveDebuffs();
      if (currentDebuffsAfterFilter.length < maxStack && nextTime > 0 && now >= nextTime) {
        activateRandomDebuff();
        setDebuffNextTime(now + getDebuffInterval(levelIndex + 1));
      }
    }
    
  }
  
  function updateDebuffUI() {
    if (UISystem?.updateDebuffUI) {
      UISystem.updateDebuffUI({
        elDebuffText,
        elDebuffDesc,
        elDebuffTimer,
        elDebuffNext,
        levelIndex,
        DebuffSystem,
        DEBUFF_INFO,
        getActiveDebuffs,
        getDebuffNextTime,
        getDebuffInterval,
        isFeverTime,
      });
    } else {
      // FEVER 타임 중에는 "FEVER 적용중" 표시
      if (isFeverTime()) {
        elDebuffText.textContent = "FEVER 적용중";
        elDebuffDesc.textContent = "모든 디버프가 일시 중지됩니다";
        elDebuffDesc.hidden = false;
        elDebuffTimer.hidden = true;
        elDebuffNext.hidden = true;
        
        // 모바일 헤드바 디버프 업데이트
        if (isMobile() && mobileDebuffText) {
          mobileDebuffText.textContent = "FEVER";
        }
        return;
      }
      
      const currentDebuffs = getActiveDebuffs();
      if (currentDebuffs.length > 0) {
        const firstDebuff = currentDebuffs[0];
        const debuffInfo = DEBUFF_INFO[firstDebuff.type];
        const elapsed = Game.elapsedMs() - firstDebuff.startTime;
        const remaining = Math.max(0, firstDebuff.duration - elapsed);
        const remainingSeconds = Math.ceil(remaining / 1000);
        
        if (debuffInfo) {
          const debuffText = currentDebuffs.length > 1 
            ? `${debuffInfo.name} 외 ${currentDebuffs.length - 1}개`
            : debuffInfo.name;
          elDebuffText.textContent = debuffText;
          elDebuffDesc.textContent = debuffInfo.desc;
          elDebuffDesc.hidden = false;
          elDebuffTimer.textContent = `남은 시간: ${remainingSeconds}초`;
          elDebuffTimer.hidden = false;
          elDebuffNext.hidden = true;
          
          // 모바일 헤드바 디버프 업데이트
          if (isMobile() && mobileDebuffText) {
            mobileDebuffText.textContent = debuffText;
          }
        }
      } else {
        elDebuffText.textContent = "대기 중";
        elDebuffDesc.hidden = true;
        elDebuffTimer.hidden = true;
        
        // 모바일 헤드바 디버프 업데이트
        if (isMobile() && mobileDebuffText) {
          mobileDebuffText.textContent = "대기 중";
        }
        
        if (levelIndex >= 1) {
          const interval = getDebuffInterval(levelIndex + 1);
          const nextTime = getDebuffNextTime();
          const timeUntilNext = nextTime > 0 
            ? Math.max(0, nextTime - elapsed)
            : 0;
          const secondsUntilNext = Math.ceil(timeUntilNext / 1000);
          
          if (secondsUntilNext > 0) {
            elDebuffNext.textContent = `다음: ${secondsUntilNext}초 후`;
          } else {
            elDebuffNext.textContent = `다음: 레벨업 시`;
          }
          elDebuffNext.hidden = false;
    } else {
          elDebuffNext.textContent = `다음: LV 2부터`;
          elDebuffNext.hidden = false;
        }
      }
    }
  }

  // ============================================
  // UI 업데이트
  // ============================================
  function updateHud() {
    if (UISystem?.updateHud) {
      UISystem.updateHud({
        elScore,
        elCombo,
        elLevel,
        elHi,
        elHeartsCount,
        score,
        highScore,
        levelIndex,
        LV,
        hearts,
        ComboSystem,
        fill,
        multEl,
        DebuffSystem,
        updateComboUI,
      });
    } else {
      elScore.textContent = `₩${score.toLocaleString('ko-KR')}`;
      elCombo.textContent = `×${getComboCount() || 1}`;
      elLevel.textContent = `LV ${LV[levelIndex]?.id || levelIndex + 1}`;
    }
    
    // 모바일 헤드바 업데이트
    if (mobileHeader) {
      if (mobileScore) mobileScore.textContent = `₩${score.toLocaleString('ko-KR')}`;
      if (mobileCombo) mobileCombo.textContent = `×${getComboCount() || 1}`;
      if (mobileLevel) mobileLevel.textContent = `LV ${LV[levelIndex]?.id || levelIndex + 1}`;
      if (mobileHi) mobileHi.textContent = `₩${highScore.toLocaleString('ko-KR')}`;
    }
    updateDebuffUI();
    if (mobileDebuffText) mobileDebuffText.textContent = elDebuffText.textContent;
    updateBuffsUI();
  }
  
  function updateBuffsUI() {
    if (!buffsDisplay || !BuffSystem) return;
    
    const now = elapsed;
    const activeBuffs = BuffSystem.activeBuffs || [];
    
    // 시간 제한 버프들만 필터링
    const timeBuffs = activeBuffs.filter(b => b.endTime > now);
    
    // 모든 버프 제거
    buffsDisplay.innerHTML = '';
    
    // 시간 제한 버프들 표시
    timeBuffs.forEach(buff => {
      const remaining = Math.max(0, buff.endTime - now);
      const seconds = Math.ceil(remaining / 1000);
      
      const buffDiv = document.createElement('div');
      buffDiv.className = 'buff-item';
      
      let icon = '';
      if (buff.type === BUFFS.INSURANCE) icon = "보험";
      if (buff.type === BUFFS.EARLY_LEAVE) icon = '🏃';
      else if (buff.type === BUFFS.MAGNET) icon = '🧲';
      else if (buff.type === BUFFS.STOCK_BOOM) icon = '📈';
      
      buffDiv.innerHTML = `<span class="buff-icon">${icon}</span><span class="buff-time">${seconds}초</span>`;
      buffsDisplay.appendChild(buffDiv);
    });
  }
  
  function updateHearts() {
    if (UISystem?.updateHearts) {
      UISystem.updateHearts({ elHeartsCount, hearts });
    } else {
      if (elHeartsCount) elHeartsCount.textContent = `×${hearts}`;
    }
  }
  
  function loseHeart() {
    if (adminMode.enabled && adminMode.infiniteLives) return;
    if (isFeverTime()) return;
    if (hearts > 0) {
      hearts--;
      updateHearts();
      vibrate(50);
      shake(10, 250);
      if (hearts <= 0) {
        endGame();
      } else {
        popBanner(`생명 ${hearts}개 남음`);
      }
    }
  }

  function showOverlay(t, s, btn, isGameOver = false) {
    if (UISystem?.showOverlay) {
      UISystem.showOverlay(overlay, ovTitle, ovSub, btnStart, t, s, btn, isGameOver);
    } else {
    ovTitle.textContent = t;
    if (isGameOver && ovStats) {
      // 게임 오버일 때는 통계를 별도 요소로 표시
      ovSub.hidden = true;
      ovStats.hidden = false;
    } else {
      // 일반 오버레이일 때는 기존 방식 사용
      ovSub.hidden = false;
      ovSub.textContent = s;
      if (ovStats) ovStats.hidden = true;
    }
    btnStart.textContent = btn || "CONTINUE";
      overlay.hidden = false;
    overlay.style.display = "grid";
  }
    btnStart.setAttribute("aria-label", btnStart.textContent);
    overlay.querySelector(".row.small").hidden = true;
    overlay.querySelector(".panel").scrollTop = 0;
    if (!tutorialOverlay.hidden) {
      tutorialOverlay.hidden = true;
      tutorialOverlay.style.display = "none";
    }
  }
  
  function hideOverlay() {
    if (UISystem?.hideOverlay) {
      UISystem.hideOverlay(overlay);
    } else {
      overlay.hidden = true;
    overlay.style.display = "none";
    }
  }

  // ============================================
  // 메인 게임 루프
  // ============================================
  let prev = null;
  function loop(ts) {
    // 물리와 게임 타이머가 모두 같은 플레이 시간(ms)을 사용한다.
    const dt = prev === null ? 0 : Math.max(0, Math.min(ts - prev, 100));
    prev = ts;
    if (phase === "playing") {
      const stage = Game.config.stageAt(elapsed);
      elapsed += dt;
      const current = Game.config.stageAt(elapsed);
      if (stage !== current) popBanner(current.name + " 진입!", 1200);
      const deltaTime = dt / 1000;
      if (!getMeetingCallStopped()) {
        let speed = hasDebuff(DEBUFFS.COFFEE_SHORTAGE) ? 0.7 : 1;
        if (isFeverTime()) speed *= 1.15;
        AgentSystem.updatePosition(InputSystem, world, speed, dt);
      }

      // 콤보 시스템 업데이트
      if (ComboSystem?.updateCombo) ComboSystem.updateCombo(deltaTime, DebuffSystem);
      if (ComboSystem?.updateFeverTime) {
        const feverEnded = ComboSystem.updateFeverTime(deltaTime);
        // FEVER 타임이 끝나면 디버프 대기 타이머 원상 복구
        if (feverEnded) {
          setActiveDebuffs([]); // 모든 디버프 해제
          // FEVER 타임 전에 저장된 디버프 대기 타이머 시간 복구
          if (feverPausedDebuffNextTime > 0) {
            setDebuffNextTime(elapsed + feverPausedDebuffNextTime);
            feverPausedDebuffNextTime = 0; // 초기화
          }
          if (levelIndex >= 1 && !getDebuffNextTime()) {
            setDebuffNextTime(elapsed + getDebuffInterval(levelIndex + 1));
          }
          popBanner("FEVER 타임 종료!");
        }
      }
      
      // 디버프 업데이트
      if (!isFeverTime()) updateDebuff();
      
      BuffSystem.updateBuffs(world);

      // 자석 버프: +아이템만 자동 수집 처리
      if (BuffSystem && BuffSystem.hasBuff(BUFFS.MAGNET)) {
        const agent = getAgent();
        if (agent) {
          const magnetRange = 100; // 100px 범위 (더 좁힘)
          const currentDrops = getDrops();
          for (let i = currentDrops.length - 1; i >= 0; i--) {
            const d = currentDrops[i];
            if (!d || !d.alive) continue;
            
            // - 아이템(세금/빚)은 자석으로 끌어오지 않음
            if (d.type === ITEM.TAX || d.type === ITEM.DEBT) continue;
            
            // 캐릭터와의 거리 계산
            const dx = d.x - agent.x;
            const dy = d.y - agent.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            // 범위 내에 있으면 자동 수집 (135px 범위)
            if (distance <= magnetRange + d.r) {
              d.alive = false;
              const itemColor = COLOR[d.type] || "#999";
              spawnParticles(d.x, d.y, itemColor, 8);
              collect(d.type, d);
              currentDrops.splice(i, 1);
            }
          }
        }
      }
      
      // 회의 소환 디버프 처리
      if (hasDebuff(DEBUFFS.MEETING_CALL)) {
        const meetingNow = elapsed;
        const isStopped = getMeetingCallStopped();
        const nextStop = getMeetingCallNextStop();
        if (!isStopped) {
          if (nextStop === 0) {
            setMeetingCallNextStop(meetingNow + 3000);
          } else if (meetingNow >= nextStop) {
            setMeetingCallStopped(true);
            setMeetingCallNextStop(meetingNow + 500);
            const agent = getAgent();
            if (agent) agent.vx = 0;
            popBanner("📞 긴급 회의! 정지", 500);
          }
        } else {
          if (meetingNow >= nextStop) {
            setMeetingCallStopped(false);
            setMeetingCallNextStop(meetingNow + 3000);
          }
        }
      } else {
        setMeetingCallStopped(false);
        setMeetingCallNextStop(0);
      }
      
      // 구독료 폭탄 디버프 처리 (2초마다 1000원 차감)
      if (hasDebuff(DEBUFFS.SUBSCRIPTION_BOMB)) {
        const subscriptionNow = elapsed;
        const nextCharge = getSubscriptionBombNextCharge();
        if (nextCharge === 0) {
          setSubscriptionBombNextCharge(subscriptionNow + 2000);
        } else if (subscriptionNow >= nextCharge) {
          score = Math.max(0, score - 1000); // 2초마다 1000원 차감
          setSubscriptionBombNextCharge(subscriptionNow + 2000);
          if (score > 0) popBanner("구독료 차감 -1,000원 💳", 1000);
        }
      } else {
        setSubscriptionBombNextCharge(0);
      }
      
      // 회의 소환 중 캐릭터 이동 중지
      if (getMeetingCallStopped()) {
        const agent = getAgent();
        if (agent) agent.vx = 0;
      }

      if (elapsed >= ItemSystem.nextSpawnAt) {
        spawnOne();
        const interval = Game.config.spawnDelay(levelIndex + 1, elapsed, ItemSystem.spawned,
          hasDebuff(DEBUFFS.DEADLINE));
        ItemSystem.nextSpawnAt = elapsed + interval * (0.96 + Math.random() * 0.08);
      }

      // 아이템 물리 업데이트
      if (ItemSystem?.updatePhysics) {
        ItemSystem.updatePhysics(dt, world, LV[levelIndex], DebuffSystem);
      }
      
      // 충돌 및 낙하 체크
      const currentDrops = getDrops();
      for (let i = currentDrops.length - 1; i >= 0; i--) {
        const d = currentDrops[i];
        if (!d || !d.alive) {
          currentDrops.splice(i, 1);
          continue;
        }

        if (hitAgent(d)) {
          d.alive = false;
          const itemColor = COLOR[d.type] || "#999";
          spawnParticles(d.x, d.y, itemColor, (d.type === ITEM.TAX || d.type === ITEM.DEBT) ? 12 : 8);
          collect(d.type, d);
          currentDrops.splice(i, 1);
          continue;
        }

        if (d.y - d.r > world.h) {
          d.alive = false;
          // 미국 주식 떡상 아이템은 놓쳐도 생명/콤보 감소 없음
          if (d.stockBoomItem) {
            // 아무것도 하지 않음
          } else if (d.type !== ITEM.TAX && d.type !== ITEM.DEBT) {
            loseHeart();
            if (phase === "over") break;
            if (ComboSystem?.comboCount > 0) resetCombo();
          } else if (d.type === ITEM.DEBT) {
            // 빚 아이템이 화면 밖으로 떨어져 사라지면 피한 빚으로 계산
            const currentLevel = levelIndex + 1;
            let percentDeduction = 0;
            if (currentLevel <= 2) percentDeduction = 0.01;       // 1%
            else if (currentLevel <= 5) percentDeduction = 0.03;  // 3%
            else if (currentLevel <= 8) percentDeduction = 0.05;  // 5%
            else percentDeduction = 0.10;                        // 10%
            const avoidedAmount = Math.floor(score * percentDeduction);
            totalDebtAvoided += avoidedAmount;
          }
          currentDrops.splice(i, 1);
        }
      }
    }
    
    // 파티클 업데이트
    if ((phase === "playing" || phase === "over") && ItemSystem?.updateParticles) {
      ItemSystem.updateParticles(dt, world);
    }

    // 렌더링 (60fps 유지)
    if (RenderSystem?.render) {
      RenderSystem.render(ctx, cvs, world, {
        IMG,
        COLOR,
        LABEL,
        ITEM,
        drops: getDrops(),
        particles: getParticles(),
        AgentSystem,
        DebuffSystem,
        BuffSystem,
        ComboSystem,
        hasDebuff,
        DEBUFFS,
        BUFFS,
      });
    } else {
      // Fallback 렌더링
      ctx.clearRect(0, 0, cvs.width, cvs.height);
      const canvasWidth = cvs.width || WORLD_WIDTH;
      const canvasHeight = cvs.height || WORLD_HEIGHT;
      // 그라데이션 캐싱: 높이가 바뀔 때만 재생성
      if (!fallbackGradient || fallbackGradientHeight !== canvasHeight) {
        fallbackGradient = ctx.createLinearGradient(0, 0, 0, canvasHeight);
        fallbackGradient.addColorStop(0, "#87CEEB");
        fallbackGradient.addColorStop(0.5, "#5C94FC");
        fallbackGradient.addColorStop(1, "#4A7BC8");
        fallbackGradientHeight = canvasHeight;
      }
      ctx.fillStyle = fallbackGradient;
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
      
      ctx.save();
      if (isFeverTime()) {
        ctx.shadowColor = "#FF0000";
        ctx.shadowBlur = 20;
        ctx.filter = "brightness(1.2)";
      }
      // 연봉동결 디버프는 collect 함수에서 처리 (모든 금액을 10000원으로 변경)
      
      for (const d of getDrops()) {
        if (d && d.alive) {
          if (hasDebuff(DEBUFFS.FOMO_SYNDROME) && (d.type === ITEM.TAX || d.type === ITEM.DEBT)) {
            const fakeType = ITEM.CASH1000; // FOMO 증후군: 세금/빚을 1000원으로 위장
            ctx.fillStyle = COLOR[fakeType] || "#999";
      ctx.beginPath();
            ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
          } else {
            ctx.fillStyle = COLOR[d.type] || "#999";
            ctx.beginPath();
            ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      
      if (AgentSystem?.drawAgentSprite) {
        AgentSystem.drawAgentSprite(ctx, cvs, world, IMG);
      }
      
      ctx.restore();
      
      if (hasDebuff(DEBUFFS.OVERTIME_MODE)) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
      }
      
      if (hasDebuff(DEBUFFS.REAL_ESTATE_BOOM)) {
        const overlayHeight = canvasHeight * 0.3;
        ctx.fillStyle = "rgba(139, 111, 71, 0.7)";
        ctx.fillRect(0, canvasHeight - overlayHeight, canvasWidth, overlayHeight);
      }
    }
    
    if (phase === "playing") updateHud();
    
    // 콤보 리셋 처리
    if (ComboSystem?.comboPendingReset) {
      resetCombo();
      ComboSystem.comboPendingReset = false;
      fill.style.width = '0%';
      multEl.textContent = '×1';
      multEl.style.color = "";
      multEl.style.animation = "";
    }

    requestAnimationFrame(loop);
  }

  // ============================================
  // 게임 시작/종료
  // ============================================
  function startGame() {
    starts = countEvent("mc.starts");
    Game.FX.reset();
    Game.Hub.start();
    track("game_start");
    levelIndex = 0;
    score = 0;
    hearts = MAX_HEARTS;

    // 통계 초기화
    elapsed = 0;
    world.shakeT = 0;
    feverPausedDebuffNextTime = 0;
    maxComboReached = 0;
    totalDebtAvoided = 0;

    // 이번 게임 아이템 수집 카운터 초기화
    itemsCollectedThisGame = {};

    ComboSystem.init();
    ItemSystem.init();
    ItemSystem.nextSpawnAt = 400;
    AgentSystem.init(world);
    InputSystem.init();
    DebuffSystem.init();
    BuffSystem.init();

    if (UISystem?.init) UISystem.init();
    banner.hidden = true;
    
    elDebuffText.textContent = "대기 중";
    elDebuffDesc.hidden = true;
    elDebuffTimer.hidden = true;
    elDebuffNext.hidden = false;
    
    resumeGame();
    updateHud();
  }

  function resumeGame() {
    prev = null;
    phase = "playing";
    InputSystem.init();
    hideOverlay();
    cvs.focus({ preventScroll: true });
  }

  /**
   * 시간 포맷팅 (초를 분:초 형식으로)
   * @param {number} seconds - 초 단위 시간
   * @returns {string} "X분 Y초" 형식의 문자열
   */
  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}분 ${secs}초`;
  }
  
  /**
   * 점수에 따른 등급 계산
   * @param {number} score - 게임 점수
   * @returns {string} 등급 (KING, S, A, B, C, D)
   */
  function getGrade(score) {
    if (score >= 5000000) return "KING";
    if (score >= 2000000) return "S";
    if (score >= 1500000) return "A";
    if (score >= 1000000) return "B";
    if (score >= 500000) return "C";
    return "D";
  }
  
  /**
   * 등급에 따른 엔딩 메시지 반환
   * @param {number} score - 게임 점수
   * @returns {string} 엔딩 메시지
   */
  function getEndingMessage(score) {
    const grade = getGrade(score);
    switch (grade) {
      case "KING":
        return "🍗 깐부치킨으로 가십시오! 🍗";
      case "S":
        return "🎉 축하합니다! 부의 자유 달성! 이제 당신은 파이어족입니다!";
      case "A":
        return "💎 훌륭해요! 경제적 여유가 생겼습니다. 조금만 더!";
      case "B":
        return "👍 잘했어요! 평범한 직장인의 삶, 나쁘지 않네요.";
      case "C":
        return "😅 그래도 월급은 있어요... 다음엔 더 잘할 수 있어요!";
      case "D":
        return "😭 이번 달도 마이너스... 소비 습관을 점검해보세요.";
      default:
        return "게임 오버";
    }
  }

  function endGame() {
    if (phase !== "playing") return;
    phase = "over";
    world.shakeT = 0;
    lockTouchScroll(false);
    InputSystem.init();

    // 게임오버 폭발 효과
    const agent = getAgent();
    if (agent && ItemSystem?.spawnExplosion) {
      ItemSystem.spawnExplosion(agent.x, agent.y);
    }


    const survivalTime = elapsed / 1000;
    const finalMaxCombo = Math.max(maxComboReached, getComboCount() || 0);
    const isNewRecord = score > highScore;
    const previous = { ...playerStats.achievements };
    const saved = Game.StatsSystem.recordGame(playerStats, {
      score, maxCombo: finalMaxCombo, level: levelIndex + 1,
      survivalTime, itemsCollected: itemsCollectedThisGame,
    });
    const progress = Game.Hub.finish({ score, combo: finalMaxCombo, time: survivalTime,
      items: itemsCollectedThisGame, previous });
    highScore = playerStats.bestScore;
    track("game_over");
    updateHud();
    const endingMessage = getEndingMessage(score);
    const grade = getGrade(score);
    
    // 통계를 별도 요소로 생성
    if (ovStats) {
      ovStats.innerHTML = ''; // 기존 내용 초기화
      
      // 제목
      const titleDiv = document.createElement('div');
      titleDiv.className = 'stat-item';
      titleDiv.style.textAlign = 'center';
      titleDiv.style.fontWeight = 'bold';
      titleDiv.style.fontSize = 'clamp(13px, 3.2vw, 17px)';
      titleDiv.textContent = '📊 플레이 결과';
      ovStats.appendChild(titleDiv);
      ovStats.appendChild(progress);
      
      if (!saved) {
        const warning = document.createElement("div");
        warning.className = "stat-item";
        warning.textContent = "기록을 저장할 수 없어 이 탭에서만 유지됩니다.";
        ovStats.appendChild(warning);
      }

      // 신기록 표시 (오버레이에만)
      if (isNewRecord) {
        const newRecordDiv = document.createElement('div');
        newRecordDiv.className = 'stat-item';
        newRecordDiv.style.textAlign = 'center';
        newRecordDiv.style.fontWeight = 'bold';
        newRecordDiv.style.color = '#FFD700';
        newRecordDiv.style.fontSize = 'clamp(14px, 3.5vw, 18px)';
        newRecordDiv.textContent = '🎉 신기록 달성! 🎉';
        ovStats.appendChild(newRecordDiv);
        
      }
      
      // 구분선
      const divider1 = document.createElement('div');
      divider1.className = 'stat-divider';
      ovStats.appendChild(divider1);
      
      // 획득 총액
      const scoreDiv = document.createElement('div');
      scoreDiv.className = 'stat-item';
      scoreDiv.textContent = `💰 획득 총액: ₩${score.toLocaleString('ko-KR')}`;
      ovStats.appendChild(scoreDiv);
      
      // 피한 빚
      const debtDiv = document.createElement('div');
      debtDiv.className = 'stat-item';
      debtDiv.textContent = `🛡️ 피한 빚: ₩${totalDebtAvoided.toLocaleString('ko-KR')}`;
      ovStats.appendChild(debtDiv);
      
      // 최고 콤보
      const comboDiv = document.createElement('div');
      comboDiv.className = 'stat-item';
      comboDiv.textContent = `🔥 최고 콤보: ${finalMaxCombo}`;
      ovStats.appendChild(comboDiv);
      
      // 생존 시간
      const timeDiv = document.createElement('div');
      timeDiv.className = 'stat-item';
      timeDiv.textContent = `⏱️ 생존 시간: ${formatTime(survivalTime)}`;
      ovStats.appendChild(timeDiv);
      
      // 경제력 등급
      const gradeDiv = document.createElement('div');
      gradeDiv.className = 'stat-item';
      gradeDiv.textContent = `📈 경제력 등급: ${grade}`;
      ovStats.appendChild(gradeDiv);
      
      // 구분선
      const divider2 = document.createElement('div');
      divider2.className = 'stat-divider';
      ovStats.appendChild(divider2);

      // 역대 최고 기록 표시
      if (playerStats) {
        const bestRecordsTitle = document.createElement('div');
        bestRecordsTitle.className = 'stat-item';
        bestRecordsTitle.style.textAlign = 'center';
        bestRecordsTitle.style.fontWeight = 'bold';
        bestRecordsTitle.style.fontSize = 'clamp(11px, 2.8vw, 14px)';
        bestRecordsTitle.style.color = '#FFE66D';
        bestRecordsTitle.textContent = '🏆 역대 최고 기록';
        ovStats.appendChild(bestRecordsTitle);

        const bestScoreDiv = document.createElement('div');
        bestScoreDiv.className = 'stat-item';
        bestScoreDiv.style.fontSize = 'clamp(9px, 2.2vw, 11px)';
        bestScoreDiv.textContent = `최고 점수: ₩${playerStats.bestScore.toLocaleString('ko-KR')}`;
        ovStats.appendChild(bestScoreDiv);

        const bestComboDiv = document.createElement('div');
        bestComboDiv.className = 'stat-item';
        bestComboDiv.style.fontSize = 'clamp(9px, 2.2vw, 11px)';
        bestComboDiv.textContent = `최고 콤보: ${playerStats.bestCombo}`;
        ovStats.appendChild(bestComboDiv);

        const totalGamesDiv = document.createElement('div');
        totalGamesDiv.className = 'stat-item';
        totalGamesDiv.style.fontSize = 'clamp(9px, 2.2vw, 11px)';
        totalGamesDiv.textContent = `총 플레이: ${playerStats.totalGames}게임`;
        ovStats.appendChild(totalGamesDiv);

        if (saved) {
          const counts = document.createElement("div");
          counts.className = "stat-item";
          counts.textContent = `이 브라우저 · v1.0 방문 ${visits}회 · 시작 ${starts}회`;
          ovStats.appendChild(counts);
        }

        const divider3 = document.createElement('div');
        divider3.className = 'stat-divider';
        ovStats.appendChild(divider3);
      }

      // 엔딩 메시지
      const endingDiv = document.createElement('div');
      endingDiv.className = 'stat-item ending-message';
      endingDiv.textContent = endingMessage;
      ovStats.appendChild(endingDiv);
    }
    
    showOverlay(
      `GAME OVER - ${grade}등급`,
      '',
      "다시 시작",
      true // 게임 오버 플래그
    );
  }

  // ============================================
  // 이벤트 리스너
  // ============================================
  if (InputSystem?.setupEventListeners) {
    InputSystem.setupEventListeners(cvs, world);
  }

  function pauseGame() {
    if (phase !== "playing") return;
    phase = "paused";
    world.shakeT = 0;
    lockTouchScroll(false);
    InputSystem.init();
    showOverlay("일시정지", "계속하기를 누르면 3초 뒤에 다시 시작합니다.", "계속하기");
    btnStart.focus({ preventScroll: true });
  }

  window.addEventListener("keydown", e => {
    if ($("hub").open || e.repeat || !["Escape", " "].includes(e.key)) return;
    if (!tutorialOverlay.hidden) {
      if (e.key === "Escape") btnCloseTutorial.click();
      return;
    }
    if (e.key === " " && e.target.closest?.("button, a")) return;
    if (phase === "playing") pauseGame();
    else if (phase === "paused") beginCountdown();
    else return;
    e.preventDefault();
  });

  if (btnStartPrologue) {
    btnStartPrologue.addEventListener("click", () => {

      if (prologueOverlay) {
        prologueOverlay.style.transition = "opacity 0.5s ease-out";
        prologueOverlay.style.opacity = "0";

        setTimeout(() => {
          if (prologueOverlay) {
            prologueOverlay.hidden = true;
            prologueOverlay.style.display = "none";
          }
          if (overlay) {
            overlay.hidden = false;
            overlay.style.display = "grid";
            overlay.style.opacity = "1"; // 즉시 표시

            // 버튼에 포커스
            if (btnStart) {
              setTimeout(() => btnStart.focus(), 100);
            }
          }
        }, 500);
      }
    });
  }
  
  const countdownEl = document.getElementById("countdown");
  
  let countdownTimer;
  let countdownOrigin;
  function beginCountdown() {
    if (overlay.hidden || !tutorialOverlay.hidden || document.hidden || !["menu", "paused", "over"].includes(phase)) return;
    if (!muted) Game.Sound.unlock();
    countdownOrigin = phase;
    phase = "countdown";
    lockTouchScroll(true);
    hideOverlay();
    let count = 3;
    function tick() {
      if (document.hidden) return suspend();
      if (count === 0) {
        countdownEl.hidden = true;
        if (countdownOrigin === "paused") resumeGame();
        else startGame();
        return;
      }
      countdownEl.textContent = String(count--);
      countdownEl.hidden = false;
      countdownTimer = setTimeout(tick, 1000);
    }
    tick();
  }

  function suspend() {
    if (phase === "countdown") {
      clearTimeout(countdownTimer);
      countdownEl.hidden = true;
      phase = countdownOrigin;
      lockTouchScroll(false);
      overlay.hidden = false;
      overlay.style.display = "grid";
    } else {
      pauseGame();
    }
  }

  btnStart.addEventListener("click", beginCountdown);
  // 스와이프 직후 브라우저가 합성 클릭을 생략해도 버튼 안에서 끝난 탭은 받는다.
  btnPause.addEventListener("pointerup", e => {
    if (e.pointerType !== "touch" || !e.isPrimary) return;
    const { left, right, top, bottom } = btnPause.getBoundingClientRect();
    if (e.clientX >= left && e.clientX <= right && e.clientY >= top && e.clientY <= bottom) {
      pauseGame();
    }
  });
  // 마우스·키보드 및 접근성 도구 지원. pauseGame은 진행 중일 때만 작동한다.
  btnPause.addEventListener("click", pauseGame);
  // 터치 환경에서는 실제 페이지 이탈만 자동 정지로 처리한다.
  if (!touchLayout) window.addEventListener("blur", suspend);
  window.addEventListener("pagehide", suspend);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) suspend();
  });

  // ============================================
  // 튜토리얼 페이지 관리
  // ============================================
  let tutorialCurrentPage = 0;
  let tutorialTotalPages = 3; // 동적으로 계산됨
  const DEBUFFS_PER_PAGE = 5; // 페이지당 디버프 개수
  
  function initTutorialPages() {
    const tutorialPagesContainer = tutorialOverlay?.querySelector('.tutorial-pages');
    if (!tutorialPagesContainer) return;
    
    // 기존 디버프 페이지들 제거 (data-page가 숫자인 것들)
    const existingDebuffPages = tutorialPagesContainer.querySelectorAll('.tutorial-page[data-page]:not([data-page="0"]):not([data-page="buff"])');
    existingDebuffPages.forEach(page => page.remove());
    
    // 디버프 정보를 페이지별로 나누기
    if (DEBUFF_INFO) {
      const debuffTypes = Object.keys(DEBUFF_INFO);
      const debuffPages = [];
      
      // 5개씩 나누기
      for (let i = 0; i < debuffTypes.length; i += DEBUFFS_PER_PAGE) {
        const pageDebuffs = debuffTypes.slice(i, i + DEBUFFS_PER_PAGE);
        debuffPages.push(pageDebuffs);
      }
      
      // 디버프 페이지들 생성
      debuffPages.forEach((pageDebuffs, pageIndex) => {
        const pageDiv = document.createElement('div');
        pageDiv.className = 'tutorial-page';
        pageDiv.setAttribute('data-page', String(pageIndex + 1)); // 페이지 번호는 1부터 시작
        
        const contentDiv = document.createElement('div');
        contentDiv.className = 'tutorial-content';
        
        const titleP = document.createElement('p');
        titleP.innerHTML = '<strong>디버프 항목:</strong>';
        contentDiv.appendChild(titleP);
        
        const listDiv = document.createElement('div');
        listDiv.className = 'tutorial-list';
        
        pageDebuffs.forEach(debuffType => {
          const debuffInfo = DEBUFF_INFO[debuffType];
          if (debuffInfo) {
            const itemDiv = document.createElement('div');
            itemDiv.className = 'tutorial-item';
            const nameSpan = document.createElement('span');
            nameSpan.className = 'item-name';
            nameSpan.textContent = debuffInfo.name;
            const descSpan = document.createElement('span');
            descSpan.className = 'item-desc';
            descSpan.textContent = debuffInfo.desc;
            itemDiv.appendChild(nameSpan);
            itemDiv.appendChild(descSpan);
            listDiv.appendChild(itemDiv);
          }
        });
        
        contentDiv.appendChild(listDiv);
        pageDiv.appendChild(contentDiv);
        
        // 버프 페이지 앞에 삽입
        const buffPage = tutorialPagesContainer.querySelector('.tutorial-page[data-page="buff"]');
        if (buffPage) {
          tutorialPagesContainer.insertBefore(pageDiv, buffPage);
        } else {
          tutorialPagesContainer.appendChild(pageDiv);
        }
      });
      
      // 총 페이지 수 업데이트 (기본 룰 1개 + 디버프 페이지들 + 버프 1개)
      tutorialTotalPages = 1 + debuffPages.length + 1;
    }
    
    // 버프 정보 표시
    if (tutorialBuffs) {
      tutorialBuffs.innerHTML = '';
      
      // FEVER 타임
      const feverDiv = document.createElement('div');
      feverDiv.className = 'tutorial-item';
      const feverName = document.createElement('span');
      feverName.className = 'item-name';
      feverName.textContent = '🔥 FEVER 타임';
      const feverDesc = document.createElement('span');
      feverDesc.className = 'item-desc';
      feverDesc.textContent = '25, 50, 75, 100 콤보 달성 시 발동. 모든 디버프 해제, 세금/빚 차감 무시, 현금 획득 2배';
      feverDiv.appendChild(feverName);
      feverDiv.appendChild(feverDesc);
      tutorialBuffs.appendChild(feverDiv);
      
      // 콤보 배수 (combo.js의 getComboMultiplier 반영)
      const comboDiv = document.createElement('div');
      comboDiv.className = 'tutorial-item';
      const comboName = document.createElement('span');
      comboName.className = 'item-name';
      comboName.textContent = '⚡ 콤보 배수';
      const comboDesc = document.createElement('span');
      comboDesc.className = 'item-desc';
      comboDesc.textContent = '25+ 콤보: 1.25배, 50+ 콤보: 1.5배, 75+ 콤보: 1.75배, 100+ 콤보: 2.0배 (MAX COMBO!!!)';
      comboDiv.appendChild(comboName);
      comboDiv.appendChild(comboDesc);
      tutorialBuffs.appendChild(comboDiv);
      
      // 조기퇴근 버프
      const earlyLeaveDiv = document.createElement('div');
      earlyLeaveDiv.className = 'tutorial-item';
      const earlyLeaveName = document.createElement('span');
      earlyLeaveName.className = 'item-name';
      earlyLeaveName.textContent = '🏃 조기퇴근';
      const earlyLeaveDesc = document.createElement('span');
      earlyLeaveDesc.className = 'item-desc';
      earlyLeaveDesc.textContent = '하트 2개 회복 (최대 5개). 가득 차면 보너스 하트 1개';
      earlyLeaveDiv.appendChild(earlyLeaveName);
      earlyLeaveDiv.appendChild(earlyLeaveDesc);
      tutorialBuffs.appendChild(earlyLeaveDiv);
      
      const insurance = document.createElement("div");
      insurance.className = "tutorial-item";
      insurance.textContent = "안심 보험 · 8초간 세금 또는 빚 1회 방어. 콤보도 지켜 줍니다.";
      tutorialBuffs.appendChild(insurance);

      // 자석 버프
      const magnetDiv = document.createElement('div');
      magnetDiv.className = 'tutorial-item';
      const magnetName = document.createElement('span');
      magnetName.className = 'item-name';
      magnetName.textContent = '🧲 자석';
      const magnetDesc = document.createElement('span');
      magnetDesc.className = 'item-desc';
      magnetDesc.textContent = '5초간 캐릭터 주변 100px 범위 내 +아이템 자동 수집';
      magnetDiv.appendChild(magnetName);
      magnetDiv.appendChild(magnetDesc);
      tutorialBuffs.appendChild(magnetDiv);
      
      // 미국 주식 떡상 버프
      const stockBoomDiv = document.createElement('div');
      stockBoomDiv.className = 'tutorial-item';
      const stockBoomName = document.createElement('span');
      stockBoomName.className = 'item-name';
      stockBoomName.textContent = '📈 미국 주식 떡상';
      const stockBoomDesc = document.createElement('span');
      stockBoomDesc.className = 'item-desc';
      stockBoomDesc.textContent = '3.5초간 현금이 5만원권으로 바뀝니다. 0.5초마다 추가로 나오는 지폐는 놓쳐도 생명이 줄지 않습니다.';
      stockBoomDiv.appendChild(stockBoomName);
      stockBoomDiv.appendChild(stockBoomDesc);
      tutorialBuffs.appendChild(stockBoomDiv);
    }
    
    // 첫 페이지로 리셋
    tutorialCurrentPage = 0;
    updateTutorialPage();
  }
  
  function updateTutorialPage() {
    tutorialOverlay.querySelector(".tutorial-pages").scrollTop = 0;
    // 모든 페이지 숨기기
    const pages = tutorialOverlay?.querySelectorAll('.tutorial-page');
    if (pages) {
      pages.forEach((page, index) => {
        if (index === tutorialCurrentPage) {
          page.classList.add('active');
        } else {
          page.classList.remove('active');
        }
      });
    }
    
    // 총 페이지 수 다시 계산 (디버프 페이지 수가 변경되었을 수 있음)
    const allPages = tutorialOverlay?.querySelectorAll('.tutorial-page');
    if (allPages) {
      tutorialTotalPages = allPages.length;
    }
    
    // 페이지 인디케이터 업데이트
    if (tutorialPageIndicator) {
      tutorialPageIndicator.textContent = `${tutorialCurrentPage + 1} / ${tutorialTotalPages}`;
    }
    
    // 이전/다음 버튼 상태 업데이트
    if (btnTutorialPrev) {
      btnTutorialPrev.disabled = tutorialCurrentPage === 0;
      btnTutorialPrev.style.opacity = tutorialCurrentPage === 0 ? '0.5' : '1';
    }
    if (btnTutorialNext) {
      btnTutorialNext.disabled = tutorialCurrentPage === tutorialTotalPages - 1;
      btnTutorialNext.style.opacity = tutorialCurrentPage === tutorialTotalPages - 1 ? '0.5' : '1';
    }
  }
  
  function goToTutorialPage(page) {
    if (page >= 0 && page < tutorialTotalPages) {
      tutorialCurrentPage = page;
      updateTutorialPage();
    }
  }
  
  btnTutorial.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    overlay.hidden = true;
    overlay.style.display = "none";
    tutorialOverlay.hidden = false;
    tutorialOverlay.style.display = "grid";
    initTutorialPages();
  });
  
  btnCloseTutorial.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    tutorialOverlay.hidden = true;
    tutorialOverlay.style.display = "none";
    overlay.hidden = false;
    overlay.style.display = "grid";
    // 페이지 리셋
    tutorialCurrentPage = 0;
    updateTutorialPage();
  });
  
  if (btnTutorialPrev) {
    btnTutorialPrev.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (tutorialCurrentPage > 0) {
        goToTutorialPage(tutorialCurrentPage - 1);
      }
    });
  }
  
  if (btnTutorialNext) {
    btnTutorialNext.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (tutorialCurrentPage < tutorialTotalPages - 1) {
        goToTutorialPage(tutorialCurrentPage + 1);
      }
    });
  }
  
  btnMute.addEventListener("click", () => {
    muted = !muted;
    btnMute.setAttribute("aria-pressed", String(muted));
    btnMute.textContent = muted ? "🔇" : "🔊";
    
    Game.Sound.setMuted(muted);
  });

  btnShare.addEventListener("click", async () => {
    if (phase === "playing") pauseGame();
    const text = score ? `머니 캐쳐에서 ${score.toLocaleString("ko-KR")}원을 모았어요! 내 기록에 도전해 보세요.` :
      "머니 캐쳐에서 떨어지는 돈을 받고 세금과 빚을 피하세요!";
    try {
      if (navigator.share) {
        await navigator.share({ 
          text,
          url: PRODUCTION_URL,
          title: "머니 캐쳐"
        });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${text} ${PRODUCTION_URL}`);
        popBanner("링크 복사됨! ✨");
      } else {
        const shareText = `${text} ${PRODUCTION_URL}`;
        const textarea = document.createElement("textarea");
        textarea.value = shareText;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        try {
          if (!document.execCommand("copy")) throw new Error("copy failed");
          popBanner("링크 복사됨! ✨");
        } catch (err) {
          popBanner("수동으로 복사해주세요");
        }
        document.body.removeChild(textarea);
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        console.warn("공유 실패:", err);
        try {
          if (navigator.clipboard) {
            await navigator.clipboard.writeText(`${text} ${PRODUCTION_URL}`);
            popBanner("링크 복사됨! ✨");
          }
        } catch (clipErr) {
          popBanner("공유할 수 없습니다");
        }
      }
    }
  });
  
  // ============================================
  // 초기화
  // ============================================
  elLevel.textContent = `LV ${LV[levelIndex]?.id || levelIndex + 1}`;
  elHi.textContent = highScore;
  elDebuffText.textContent = "대기 중";
  elDebuffDesc.hidden = true;
  elDebuffTimer.hidden = true;
  elDebuffNext.textContent = "다음: LV 2부터";
  elDebuffNext.hidden = false;
  updateHearts();
  
  // 프롤로그 화면 표시 (초기 화면)
  if (prologueOverlay) {
    prologueOverlay.hidden = false;
    prologueOverlay.style.display = "grid";
  }
  if (overlay) {
    overlay.hidden = true;
    overlay.style.display = "none";
  }
  
  updateHud();
  requestAnimationFrame(loop);

  // 관리자 모드 (로컬 개발 환경에서만 사용 가능)
  if (isLocal) {
    window.enableAdminMode = function() {
      adminMode.enabled = true;
      adminMode.infiniteLives = true;
      adminMode.scoreMultiplier = 10.0;
      if (typeof popBanner !== 'undefined') {
        popBanner("관리자 모드 활성화! 🔧", 2000);
      }
    };

    window.disableAdminMode = function() {
      adminMode.enabled = false;
      adminMode.infiniteLives = false;
      adminMode.scoreMultiplier = 1.0;
      if (typeof popBanner !== 'undefined') {
        popBanner("관리자 모드 비활성화", 2000);
      }
    };
  }

  Game.paused = () => phase !== "playing";
  Game.gameOver = () => phase === "over";
  Game.isCountdownActive = () => phase === "countdown";
  Game.getMeetingCallStopped = getMeetingCallStopped;
  Game.getMeetingCallNextStop = getMeetingCallNextStop;
  Game.getSubscriptionBombNextCharge = getSubscriptionBombNextCharge;
})();
