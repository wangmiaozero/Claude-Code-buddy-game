/**
 * Boss 战斗服务
 * 管理每日Boss、周本Boss、等级Boss的挑战逻辑
 */

import {
  formatDurationLocalized,
  getDailyResetStart,
  getNextDailyReset,
  getWeeklyResetStart,
  getNextWeeklyReset,
  now,
} from '../utils/time.js';
import { t } from '../i18n/index.js';
import {
  DAILY_BOSS_POOL,
  WEEKLY_BOSS_POOL,
  LEVEL_BOSSES,
} from '../config/boss.config.js';
import { BattleService } from './BattleService.js';
import { ResourceService } from './ResourceService.js';
import { calcLevelFromExpForPet } from '../core/experience.js';

const DAILY_RESET_HOUR = 4;
const WEEKLY_RESET_WEEKDAY = 1;
const WEEKLY_RESET_HOUR = 4;

export class BossService {
  /**
   * 获取今日 Boss（每天凌晨4点刷新）
   */
  static getDailyBoss(bossRecord, ts = now()) {
    const rec = bossRecord.dailyBoss;
    const currentPeriodStart = getDailyResetStart(ts, DAILY_RESET_HOUR);

    if (rec.periodStart === currentPeriodStart && rec.currentBossId) {
      return DAILY_BOSS_POOL.find(b => b.id === rec.currentBossId) || pickStableBoss(DAILY_BOSS_POOL, `daily:${currentPeriodStart}`);
    }

    return pickStableBoss(DAILY_BOSS_POOL, `daily:${currentPeriodStart}`);
  }

  /**
   * 获取本周 Boss（每周一凌晨4点刷新）
   */
  static getWeeklyBoss(bossRecord, ts = now()) {
    const rec = bossRecord.weeklyBoss;
    const currentPeriodStart = getWeeklyResetStart(ts, WEEKLY_RESET_WEEKDAY, WEEKLY_RESET_HOUR);

    if (rec.periodStart === currentPeriodStart && rec.currentBossId) {
      return WEEKLY_BOSS_POOL.find(b => b.id === rec.currentBossId) || pickStableBoss(WEEKLY_BOSS_POOL, `weekly:${currentPeriodStart}`);
    }

    return pickStableBoss(WEEKLY_BOSS_POOL, `weekly:${currentPeriodStart}`);
  }

  /**
   * 检查每日Boss是否可挑战
   */
  static canChallengeDailyBoss(bossRecord, ts = now()) {
    const lastChallengeTime = bossRecord.dailyBoss.lastChallengeTime || 0;
    if (!lastChallengeTime) return true;

    return getDailyResetStart(ts, DAILY_RESET_HOUR) > getDailyResetStart(lastChallengeTime, DAILY_RESET_HOUR);
  }

  /**
   * 检查周本Boss是否可挑战
   */
  static canChallengeWeeklyBoss(bossRecord, ts = now()) {
    const lastChallengeTime = bossRecord.weeklyBoss.lastChallengeTime || 0;
    if (!lastChallengeTime) return true;

    return getWeeklyResetStart(ts, WEEKLY_RESET_WEEKDAY, WEEKLY_RESET_HOUR) >
      getWeeklyResetStart(lastChallengeTime, WEEKLY_RESET_WEEKDAY, WEEKLY_RESET_HOUR);
  }

  /**
   * 每日Boss冷却剩余时间（毫秒）
   */
  static dailyBossCooldownRemaining(bossRecord, ts = now()) {
    if (BossService.canChallengeDailyBoss(bossRecord, ts)) return 0;
    return Math.max(0, getNextDailyReset(ts, DAILY_RESET_HOUR) - ts);
  }

  /**
   * 周本Boss冷却剩余时间（毫秒）
   */
  static weeklyBossCooldownRemaining(bossRecord, ts = now()) {
    if (BossService.canChallengeWeeklyBoss(bossRecord, ts)) return 0;
    return Math.max(0, getNextWeeklyReset(ts, WEEKLY_RESET_WEEKDAY, WEEKLY_RESET_HOUR) - ts);
  }

  /**
   * 格式化剩余冷却时间为可读字符串
   */
  static formatCooldown(ms) {
    if (ms <= 0) return t('boss.fmt.ready');
    return t('boss.cooldown.line', { d: formatDurationLocalized(ms) });
  }

  /**
   * 执行每日Boss挑战
   * @returns {{ success, message, battleResult, settlement, updatedBossRecord }}
   */
  static async challengeDailyBoss(pet, resources, bossRecord, onTurn = null, inventory = null, allPets = null) {
    const currentTime = now();
    if (!BossService.canChallengeDailyBoss(bossRecord, currentTime)) {
      const remaining = BossService.dailyBossCooldownRemaining(bossRecord, currentTime);
      return { success: false, message: t('boss.msg.dailyBlock', { line: t('boss.cooldown.line', { d: formatDurationLocalized(remaining) }) }) };
    }

    const boss = BossService.getDailyBoss(bossRecord, currentTime);
    const { level } = calcLevelFromExpForPet(pet);

    const startResult = BattleService.startBossBattle(pet, resources, boss, level, { inventory, allPets });
    if (!startResult.success) return { success: false, message: startResult.message };

    const { enemy, playerCombatant, enemyCombatant, startLogs = [] } = startResult;
    if (startLogs.length > 0 && onTurn) await onTurn(startLogs);
    const battleResult = await BattleService.runBattle(playerCombatant, enemyCombatant, onTurn, startResult.battleCtx);
    const settlement = BattleService.settleBossBattle(pet, resources, boss, battleResult.winner, { inventory, allPets });

    const updatedBossRecord = battleResult.winner === 'player'
      ? {
          ...bossRecord,
          dailyBoss: {
            lastChallengeTime: currentTime,
            currentBossId: boss.id,
            periodStart: getDailyResetStart(currentTime, DAILY_RESET_HOUR),
          },
        }
      : bossRecord;

    return { success: true, boss, enemy, battleResult, settlement, updatedBossRecord };
  }

  /**
   * 执行周本Boss挑战
   */
  static async challengeWeeklyBoss(pet, resources, bossRecord, onTurn = null, inventory = null, allPets = null) {
    const currentTime = now();
    if (!BossService.canChallengeWeeklyBoss(bossRecord, currentTime)) {
      const remaining = BossService.weeklyBossCooldownRemaining(bossRecord, currentTime);
      return { success: false, message: t('boss.msg.weeklyBlock', { line: t('boss.cooldown.line', { d: formatDurationLocalized(remaining) }) }) };
    }

    const boss = BossService.getWeeklyBoss(bossRecord, currentTime);
    const { level } = calcLevelFromExpForPet(pet);

    const startResult = BattleService.startBossBattle(pet, resources, boss, level, { inventory, allPets });
    if (!startResult.success) return { success: false, message: startResult.message };

    const { enemy, playerCombatant, enemyCombatant, startLogs = [] } = startResult;
    if (startLogs.length > 0 && onTurn) await onTurn(startLogs);
    const battleResult = await BattleService.runBattle(playerCombatant, enemyCombatant, onTurn, startResult.battleCtx);
    const settlement = BattleService.settleBossBattle(pet, resources, boss, battleResult.winner, { inventory, allPets });

    const updatedBossRecord = battleResult.winner === 'player'
      ? {
          ...bossRecord,
          weeklyBoss: {
            lastChallengeTime: currentTime,
            currentBossId: boss.id,
            periodStart: getWeeklyResetStart(currentTime, WEEKLY_RESET_WEEKDAY, WEEKLY_RESET_HOUR),
          },
        }
      : bossRecord;

    return { success: true, boss, enemy, battleResult, settlement, updatedBossRecord };
  }

  /**
   * 执行等级Boss挑战（消耗Boss徽记）
   */
  static async challengeLevelBoss(pet, resources, bossRecord, bossId, onTurn = null, inventory = null, allPets = null) {
    const boss = LEVEL_BOSSES.find(b => b.id === bossId);
    if (!boss) return { success: false, message: t('boss.notFound') };

    const { level } = calcLevelFromExpForPet(pet);
    if (level < boss.requiredLevel) {
      return { success: false, message: t('boss.needLevel', { n: boss.requiredLevel }) };
    }

    const tokenCost = boss.tokenCost || 1;
    if (!ResourceService.hasEnough(resources, { bossTokens: tokenCost })) {
      return { success: false, message: t('boss.tokenShort', { n: tokenCost }) };
    }

    const resourcesAfterToken = ResourceService.deduct(resources, { bossTokens: tokenCost });
    const startResult = BattleService.startBossBattle(pet, resourcesAfterToken, boss, level, { inventory, allPets });
    if (!startResult.success) return { success: false, message: startResult.message };

    const { enemy, playerCombatant, enemyCombatant, startLogs = [] } = startResult;
    if (startLogs.length > 0 && onTurn) await onTurn(startLogs);
    const battleResult = await BattleService.runBattle(playerCombatant, enemyCombatant, onTurn, startResult.battleCtx);
    const settlement = BattleService.settleBossBattle(pet, resourcesAfterToken, boss, battleResult.winner, { inventory, allPets, isLevelBoss: true });

    const updatedBossRecord = {
      ...bossRecord,
      levelBossClears: {
        ...bossRecord.levelBossClears,
        [bossId]: (bossRecord.levelBossClears[bossId] || 0) + (battleResult.winner === 'player' ? 1 : 0),
      },
    };

    return { success: true, boss, enemy, battleResult, settlement, updatedBossRecord };
  }

  /**
   * 获取等级Boss挑战状态
   */
  static getLevelBossStatus(playerLevel, bossRecord) {
    return LEVEL_BOSSES.map(boss => ({
      ...boss,
      unlocked: playerLevel >= boss.requiredLevel,
      clearCount: bossRecord.levelBossClears[boss.id] || 0,
    }));
  }
}

function pickStableBoss(pool, seed) {
  let hash = 0;
  for (const char of seed) {
    hash = ((hash * 31) + char.charCodeAt(0)) >>> 0;
  }
  return pool[hash % pool.length];
}
