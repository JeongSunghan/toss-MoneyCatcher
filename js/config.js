/**
 * config.js - 게임 설정 및 상수 관리
 * 
 * 게임의 모든 설정값과 상수를 중앙에서 관리합니다.
 * 레벨별 난이도 데이터도 자동으로 생성합니다.
 */
(() => {
  "use strict";

  window.Game = window.Game || {};
  
  // ============================================
  // 게임 기본 설정
  // ============================================
  Game.config = {
    WORLD_WIDTH: 360,        // 게임 월드 너비
    WORLD_HEIGHT: 520,       // 게임 월드 높이
    KEYBOARD_SPEED: 380,      // 초당 월드 이동 거리
    STOCK_INTERVAL: 500,      // 추가 지폐 생성 간격 (ms)
    BUFF_MIN_LEVEL: 3,
    EARLY_LEAVE_MAX_LEVEL: 7,
    INTRO_DROPS: 3,           // 첫 세 번은 현금만 생성
    MAX_LEVEL: 10,           // 최대 레벨
    LEVEL_SCORE_INTERVAL: 15000, // 레벨업에 필요한 금액 간격 (기본값, 폴백용)
    
    /**
     * 레벨별 레벨업 필요 금액 (누적 기준)
     * 각 레벨에 도달하기 위해 필요한 누적 점수입니다.
     */
    LEVEL_SCORE_THRESHOLDS: [
      0,           // 레벨 1: 0원 (시작)
      15000,       // 레벨 2: 1.5만원
      30000,      // 레벨 3: 3 만원 
      80000,      // 레벨 4: 8만원 
      150000,      // 레벨 5: 15만원 
      350000,      // 레벨 6: 35만원 
      600000,     // 레벨 7: 60만원 
      1000000,     // 레벨 8: 100만원 
      1500000,     // 레벨 9: 150만원
      3000000,     // 레벨 10: 300만원 
    ],
    
    /**
     * 현재 점수로부터 레벨 계산
     * 누적 점수 기준으로 레벨을 계산합니다.
     * @param {number} score - 현재 점수
     * @returns {number} 레벨 (0-based, 최대 MAX_LEVEL - 1)
     */
    calculateLevelFromScore(score) {
      // this 바인딩 문제를 피하기 위해 Game.config를 직접 참조
      const config = window.Game?.config || this;
      const thresholds = config.LEVEL_SCORE_THRESHOLDS;
      const maxLevel = config.MAX_LEVEL;
      
      if (!thresholds || thresholds.length === 0) {
        // 폴백: 기본 간격 사용
        const interval = config.LEVEL_SCORE_INTERVAL || 15000;
        return Math.min(maxLevel - 1, Math.floor(score / interval));
      }
      
      let level = 0; // 0-based (레벨 1 = 0)
      
      // 레벨 1은 0원부터 시작하므로 항상 가능
      // 각 레벨의 누적 점수 기준과 비교
      for (let i = 1; i < thresholds.length; i++) {
        if (score >= thresholds[i]) {
          level = i; // 1-based (레벨 2 = 1, 레벨 3 = 2, ...)
        } else {
          break;
        }
      }
      
      // 0-based로 변환 (레벨 1 = index 0, 레벨 2 = index 1, ...)
      return Math.min(maxLevel - 1, level);
    },
    COMBO_DURATION: 3.0,      // 콤보 유지 시간 (초)
    FEVER_DURATION: 7.0,      // FEVER 타임 지속 시간 (초)
    MAX_HEARTS: 5,            // 최대 생명 수
    
    // 아이템별 금액 (음수는 감점)
    SCORE: {
      cash10: 10,        // 10원
      cash50: 50,        // 50원
      cash100: 100,      // 100원
      cash500: 500,      // 500원
      cash1000: 1000,    // 1000원
      cash5000: 5000,    // 5000원
      cash10000: 10000,  // 10000원
      cash50000: 50000,  // 50000원
      tax: 0,            // 세금 (퍼센트 차감으로 처리)
      debt: 0,           // 빚 (퍼센트 차감으로 처리)
    },
    
    stages: [
      { level: 1, name: "출근길", music: "overworld-trail" },
      { level: 3, name: "한강 공원", music: "overworld-trail" },
      { level: 5, name: "노을 대교", music: "puzzle-room" },
      { level: 7, name: "심야 금융가", music: "night-market" },
      { level: 10, name: "황금 새벽", music: "night-market" },
    ],
    stageAt(level) {
      return this.stages.reduce((stage, next) => level >= next.level ? next : stage);
    },
    // 배경 전환과 별개로 생존 시간에 따라 낙하 및 생성 속도를 높인다.
    paceAt(ms) {
      return ms >= 70000 ? 1.10 : ms >= 30000 ? 1.05 : 1;
    },
    spawnDelay(level, elapsed, count, rush) {
      if (count < this.INTRO_DROPS) return 850;
      const interval = level === 1 ? 770 : Game.LEVELS[level - 1].spawn;
      return Math.max(340, interval / this.paceAt(elapsed) * (rush ? 0.88 : 1));
    },

    // 아이템별 색상
    COLOR: {
      cash10: "#D4AF37",     // 금색
      cash50: "#C0C0C0",     // 은색
      cash100: "#51CF66",    // 초록색
      cash500: "#B87333",    // 구리색
      cash1000: "#4ECDC4",   // 청록색
      cash5000: "#FFE66D",   // 노란색
      cash10000: "#FFA500",  // 주황색
      cash50000: "#FF6B6B",  // 빨간색
      tax: "#FF6B6B",       // 빨간색
      debt: "#8B6F47",      // 갈색
      // 버프 아이템 색상
      buff_golden_time: "#FFD700",    // 골든타임: 금색
      buff_insurance: "#26BBA8",
      buff_leave: "#63f4be", buff_half: "#9ae7ff", expense: "#ff634e",
      buff_stock_boom: "#FF1493",     // 미국 주식 떡상: 핑크
    },
    
    // 아이템별 표시 라벨
    LABEL: {
      cash10: "10",
      cash50: "50",
      cash100: "100",
      cash500: "500",
      cash1000: "1K",
      cash5000: "5K",
      cash10000: "10K",
      cash50000: "50K",
      tax: "TAX",
      debt: "DEBT",
      // 버프 아이템 라벨
      buff_golden_time: "🏃",  // 조기퇴근
      buff_insurance: "보호",
      buff_leave: "연차", buff_half: "반차",
      buff_stock_boom: "📈",
    },
    
    // 레벨별 아이템 스폰 가중치 [타입, 가중치]
    // 레벨에 따라 다른 가중치를 반환하는 함수
    getWeightsByLevel(level) {
      // level은 1-based (1~10)
      if (level <= 2) {
        // 1~2레벨: 작은 금액 위주 (10원, 50원, 100원, 500원, 1000원)
        return [
          ["cash10", 20],
          ["cash50", 20],
          ["cash100", 20],
          ["cash500", 15],
          ["cash1000", 15],
          ["tax", 14],
          ["debt", 10],
        ];
      } else if (level <= 5) {
        // 3~5레벨: 중간 금액 추가 (5000원, 10000원 드랍하지만 비율이 현저히 적음)
        return [
          ["cash50", 15],
          ["cash100", 20],
          ["cash500", 15],
          ["cash1000", 20],
          ["cash5000", 8],
          ["cash10000", 4],
          ["tax", 14],
          ["debt", 10],
        ];
      } else if (level <= 8) {
        // 6~8레벨: 중간 금액이 평균 (5000원, 10000원이 평균)
        return [
          ["cash100", 10],
          ["cash500", 10],
          ["cash1000", 15],
          ["cash5000", 30],
          ["cash10000", 20],
          ["tax", 14],
          ["debt", 10],
        ];
      } else {
        // 9~10레벨: 큰 금액 위주 (5000원, 10000원 평균, 50000원 낮은 확률)
        return [
          ["cash1000", 5],
          ["cash5000", 35],
          ["cash10000", 35],
          ["cash50000", 5],
          ["tax", 14],
          ["debt", 10],
        ];
      }
    },
  };
  
  // ============================================
  // 아이템 타입 상수
  // ============================================
  Game.ITEM = {
    CASH10: "cash10",
    CASH50: "cash50",
    CASH100: "cash100",
    CASH500: "cash500",
    CASH1000: "cash1000",
    CASH5000: "cash5000",
    CASH10000: "cash10000",
    CASH50000: "cash50000",
    TAX: "tax",
    DEBT: "debt",
    // 버프 아이템
    BUFF_GOLDEN_TIME: "buff_golden_time",      // 골든타임
    BUFF_INSURANCE: "buff_insurance",
    BUFF_LEAVE: "buff_leave",
    BUFF_HALF: "buff_half",
    EXPENSE: "expense",
    BUFF_STOCK_BOOM: "buff_stock_boom",        // 미국 주식 떡상
  };
  
  // ============================================
  // 레벨별 난이도 데이터 생성
  // ============================================
  Game.LEVELS = [];
  for (let i = 1; i <= Game.config.MAX_LEVEL; i++) {
    // 레벨이 올라갈수록:
    // - 스폰 간격 감소 (더 빠른 스폰)
    // - 중력 증가 (더 빠른 낙하)
    // - 최대 속도 증가 (더 빠른 낙하)
    const baseSpawn = i === 1 ? 850 : 700 - (i - 1) * 50;        // 스폰 간격 (ms)
    const baseG = 0.0006 + (i - 1) * 0.00005;   // 중력 가속도
    const baseMaxSpeed = 0.38 + (i - 1) * 0.02; // 최대 낙하 속도
    
    Game.LEVELS.push({
      id: i,
      spawn: Math.max(400, baseSpawn),      // 최소 400ms
      g: Math.min(0.0012, baseG),           // 최대 0.0012
      maxSpeed: Math.min(0.65, baseMaxSpeed), // 최대 0.65
    });
  }
  
  console.log("[Config] 게임 설정 로드 완료");
})();

