/**
 * buffs.js - 버프 시스템
 * 
 * 버프 아이템의 효과를 관리합니다.
 * 자석, 미국 주식 떡상 등의 효과를 처리합니다.
 */
(() => {
  "use strict";

  window.Game = window.Game || {};
  
  // ============================================
  // 버프 타입 정의
  // ============================================
  Game.BUFFS = {
    EARLY_LEAVE: "early_leave",        // 조기퇴근: 생명력 회복/보너스 목숨
    INSURANCE: "insurance",
    MAGNET: "magnet",                  // 자석: 5초간 +아이템만 자동 수집
    STOCK_BOOM: "stock_boom",          // 미국 주식 떡상: 3.5초간 5만원권 추가 생성
  };
  
  // ============================================
  // 버프 시스템 상태 관리
  // ============================================
  Game.BuffSystem = {
    activeBuffs: [],

    get stockBoomActive() {
      return this.hasBuff(Game.BUFFS.STOCK_BOOM);
    },

    activateBuff(type, duration) {
      const now = Game.elapsedMs();
      const existing = this.activeBuffs.find(buff => buff.type === type);
      if (existing) {
        existing.endTime = Math.max(existing.endTime, now + duration);
        return;
      }
      const buff = { type, endTime: now + duration };
      if (type === Game.BUFFS.STOCK_BOOM) buff.nextSpawn = now + Game.config.STOCK_INTERVAL;
      this.activeBuffs.push(buff);
    },

    updateBuffs(world) {
      const now = Game.elapsedMs();
      for (const buff of this.activeBuffs) {
        if (buff.type !== Game.BUFFS.STOCK_BOOM) continue;
        // 추가 지폐를 생성한 뒤에만 다음 시각을 갱신한다.
        if (now >= buff.nextSpawn && buff.nextSpawn < buff.endTime) {
          Game.ItemSystem.addDrop(world, Game.ITEM.CASH50000, true);
          buff.nextSpawn += Game.config.STOCK_INTERVAL;
        }
      }
      this.activeBuffs = this.activeBuffs.filter(buff => buff.endTime > now);
    },

    consume(type) {
      if (!this.hasBuff(type)) return false;
      this.activeBuffs = this.activeBuffs.filter(buff => buff.type !== type);
      return true;
    },

    hasBuff(type) {
      return this.activeBuffs.some(buff => buff.type === type && buff.endTime > Game.elapsedMs());
    },

    init() {
      this.activeBuffs = [];
    },
  };
})();
