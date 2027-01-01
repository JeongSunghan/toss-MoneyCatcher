/**
 * debuffs.js - 디버프 시스템
 * 
 * 게임 난이도를 높이는 디버프 효과를 관리합니다.
 * 레벨이 올라갈수록 더 자주, 더 많이 발생합니다.
 */
(() => {
  "use strict";

  window.Game = window.Game || {};
  
  // ============================================
  // 디버프 타입 정의
  // ============================================
  Game.DEBUFFS = {
    DEADLINE: "deadline",
    KOSPI_DOWN: "kospi_down",           // 점수 획득량 50% 감소
    TAX_BOMB: "tax_bomb",                // 세금/빚 출현 빈도 증가
    MONDAY_BLUES: "monday_blues",        // 콤보 게이지 감소 속도 증가
    INTEREST_RATE_UP: "interest_rate_up",       // 빚 아이템 감점 2배
    LIQUIDITY_CRISIS: "liquidity_crisis",        // + 아이템 출현 빈도 50% 감소
    OVERTIME_MODE: "overtime_mode",      // 눈이 감겼다가 다시 열림
    MEETING_CALL: "meeting_call",       // 3초마다 0.5초 정지
    COFFEE_SHORTAGE: "coffee_shortage",  // 4초간 이동 속도 45% 감소
    PANIC_SELL: "panic_sell",            // 아이템 낙하 속도 2배
    SALARY_FREEZE: "salary_freeze",      // 연봉동결: 모든 금액이 10000원으로 변경
    FOMO_SYNDROME: "fomo_syndrome",      // 현금으로 보이는 세금과 빚이 잠깐씩 깜빡임
    SAVING_OBSESSION: "saving_obsession", // 획득 금액 30% 감소
    REAL_ESTATE_BOOM: "real_estate_boom",     // 바닥 경고 후 건물 솟음 · 피격 시 하트 -1
    FIXED_EXPENSES: "fixed_expenses",    // 고정지출 영수증 추가 생성
  };
  
  // ============================================
  // 디버프 상세 정보
  // ============================================
  // 게임 중에는 아이콘을 포함한 이름, 튜토리얼에서는 아이콘과 제목을 나란히 표시한다.
  function debuff(icon, title, duration, desc) {
    return { icon, title, name: icon + " " + title, duration, desc };
  }

  Game.DEBUFF_INFO = {
    [Game.DEBUFFS.DEADLINE]: debuff("⏰", "마감 압박", 8500, "아이템 등장 간격 최대 12% 단축"),
    [Game.DEBUFFS.KOSPI_DOWN]: debuff("📉", "코스피 하락", 15000, "점수 획득량 50% 감소"),
    [Game.DEBUFFS.TAX_BOMB]: debuff("💣", "세금 폭탄", 15000, "세금/빚 출현 빈도 증가"),
    [Game.DEBUFFS.MONDAY_BLUES]: debuff("😴", "월요병", 15000, "콤보 게이지 감소 속도 증가"),
    [Game.DEBUFFS.INTEREST_RATE_UP]: debuff("📈", "금리 인상", 15000, "빚 아이템 감점 2배"),
    [Game.DEBUFFS.LIQUIDITY_CRISIS]: debuff("💧", "유동성 위기", 15000, "현금 등장 가중치 50% 감소"),
    [Game.DEBUFFS.OVERTIME_MODE]: debuff("🌙", "야근 모드", 10000, "눈이 감겼다가 다시 열림"),
    [Game.DEBUFFS.MEETING_CALL]: debuff("📞", "회의 소환", 12000, "3초마다 0.5초 정지"),
    [Game.DEBUFFS.COFFEE_SHORTAGE]: debuff("☕", "카페인 부족", 4000, "이동 속도 45% 감소"),
    [Game.DEBUFFS.PANIC_SELL]: debuff("😱", "패닉셀", 8000, "낙하 속도 2배"),
    [Game.DEBUFFS.SALARY_FREEZE]: debuff("❄️", "연봉동결", 10000, "현금을 받아도 점수는 그대로, 감점은 적용"),
    [Game.DEBUFFS.FOMO_SYNDROME]: debuff("🤯", "FOMO 증후군", 12000, "현금으로 보이는 세금과 빚이 잠깐씩 깜빡임"),
    [Game.DEBUFFS.SAVING_OBSESSION]: debuff("🔒", "저축 강박", 20000, "획득 금액 30% 감소"),
    [Game.DEBUFFS.REAL_ESTATE_BOOM]: debuff("🏠", "부동산 폭등", 15000, "바닥 경고 후 건물 솟음 · 피격 시 하트 -1"),
    [Game.DEBUFFS.FIXED_EXPENSES]: debuff("💳", "고정지출", 12000, "빨간 영수증을 받으면 보유액 5% 차감"),
  };
  
  // ============================================
  // 디버프 시스템 상태 관리
  // ============================================
  Game.DebuffSystem = {
    activeDebuffs: [],              // 현재 활성화된 디버프 목록
    debuffNextTime: 0,              // 다음 디버프 발생 예정 시간
    
    // 특수 디버프별 상태 변수
    meetingCallNextStop: 0,         // 회의 소환: 다음 정지 예정 시간
    meetingCallStopped: false,      // 회의 소환: 현재 정지 중 여부
    lockedScore: 0,                 // 저축 강박: 잠긴 점수
    
    /**
     * 레벨별 디버프 발생 주기 반환
     * 레벨이 올라갈수록 더 빠르게 발생합니다.
     * @param {number} level - 현재 레벨
     * @returns {number} 디버프 발생 주기 (밀리초)
     */
    getDebuffInterval(level) {
      if (level <= 2) return 50000;      // 레벨 1-2: 50초
      if (level <= 4) return 40000;     // 레벨 3-4: 40초
      if (level <= 6) return 30000;     // 레벨 5-6: 30초
      if (level <= 8) return 20000;     // 레벨 7-8: 20초
      return 15000;                      // 레벨 9-10: 15초
    },
    
    /**
     * 최대 디버프 중첩 수 반환
     * 레벨과 관계없이 항상 1개로 고정합니다.
     * @param {number} level - 현재 레벨 (사용하지 않음)
     * @returns {number} 최대 중첩 가능한 디버프 개수 (항상 1)
     */
    getMaxDebuffStack(level) {
      return 1; // 항상 1개만 중첩 가능
    },
    
    /**
     * 특정 디버프가 활성화되어 있는지 확인
     * @param {string} debuffType - 확인할 디버프 타입
     * @returns {boolean} 활성화 여부
     */
    hasDebuff(debuffType) {
      return this.activeDebuffs.some(d => d.type === debuffType);
    },
    
    /**
     * 디버프 시스템 초기화
     * 게임 시작 시 모든 디버프 상태를 리셋합니다.
     */
    init() {
      this.activeDebuffs = [];
      this.debuffNextTime = 0;
      this.meetingCallNextStop = 0;
      this.meetingCallStopped = false;
      this.lockedScore = 0;
    }
  };
  
  console.log("[Debuffs] 디버프 시스템 로드 완료");
})();

