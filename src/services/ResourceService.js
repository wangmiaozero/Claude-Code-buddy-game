/**
 * 资源管理服务
 */

import {
  MAX_STAMINA,
  MAX_STAMINA_OVERFLOW,
  STAMINA_REGEN_PER_HOUR,
  POTION_STAMINA_RESTORE,
} from '../config/game.config.js';
import { now } from '../utils/time.js';

const STAMINA_REGEN_INTERVAL_MS = 3600000 / STAMINA_REGEN_PER_HOUR;

export class ResourceService {
  /**
   * 检查是否有足够资源
   */
  static hasEnough(resources, costs) {
    for (const [key, amount] of Object.entries(costs)) {
      if ((resources[key] || 0) < amount) return false;
    }
    return true;
  }

  /**
   * 扣除资源，返回更新后的资源对象
   */
  static deduct(resources, costs) {
    const updated = { ...resources };
    for (const [key, amount] of Object.entries(costs)) {
      updated[key] = Math.max(0, (updated[key] || 0) - amount);
    }
    return updated;
  }

  /**
   * 增加资源，返回更新后的资源对象
   * 体力不做上限限制（由调用方按场景决定上限）
   */
  static add(resources, gains) {
    const updated = { ...resources };
    for (const [key, amount] of Object.entries(gains)) {
      updated[key] = (updated[key] || 0) + amount;
    }
    return updated;
  }

  /**
   * 使用体力药剂（可溢出至 MAX_STAMINA_OVERFLOW = 2400）
   * @returns {{ resources, used, overflow }}
   */
  static usePotion(resources, count = 1) {
    const current = resources.stamina || 0;
    const available = resources.potions || 0;
    const actualCount = Math.min(count, available);
    if (actualCount <= 0) return { resources, used: 0, overflow: 0 };

    const restore = actualCount * POTION_STAMINA_RESTORE;
    const newStamina = Math.min(current + restore, MAX_STAMINA_OVERFLOW);
    const overflow = Math.max(0, newStamina - MAX_STAMINA);

    return {
      resources: {
        ...resources,
        stamina: newStamina,
        potions: available - actualCount,
      },
      used: actualCount,
      overflow,
    };
  }

  /**
   * 根据离线时间恢复体力（可溢出至 MAX_STAMINA_OVERFLOW = 2400）
   */
  static regenStamina(resources, lastExitTime, currentTime = now()) {
    const regen = Math.floor(Math.max(0, currentTime - lastExitTime) / STAMINA_REGEN_INTERVAL_MS);
    if (regen <= 0) return resources;

    const current = resources.stamina || 0;
    const newStamina = Math.min(current + regen, MAX_STAMINA_OVERFLOW);
    return { ...resources, stamina: newStamina };
  }

  /** 持久化体力结算时间，保留不足一点体力的时间余量。 */
  static settleStaminaRegen(saveData, currentTime = now()) {
    const previous = Math.min(currentTime, saveData.lastStaminaRegenTime ?? saveData.lastExitTime ?? currentTime);
    const resources = this.regenStamina(saveData.player.resources, previous, currentTime);
    const intervals = Math.floor((currentTime - previous) / STAMINA_REGEN_INTERVAL_MS);
    return {
      ...saveData,
      player: { ...saveData.player, resources },
      lastStaminaRegenTime: resources.stamina >= MAX_STAMINA_OVERFLOW
        ? currentTime
        : previous + intervals * STAMINA_REGEN_INTERVAL_MS,
    };
  }

  /**
   * 格式化资源显示
   */
  static format(resources) {
    return {
      gold: resources.gold || 0,
      food: resources.food || 0,
      trainingTickets: resources.trainingTickets || 0,
      stamina: resources.stamina || 0,
      crystals: resources.crystals || 0,
    };
  }
}
