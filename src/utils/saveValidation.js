/**
 * 存档合理性校验
 *
 * 策略：基于"账号存活时间 + 游戏产出节奏"做分级判定
 * - CLEAN：正常
 * - SUSPICIOUS：可疑（记录但不自动处理）
 * - SEVERE：严重异常（记录并提示，但不自动重置）
 *
 * 判定阈值必须足够保守，避免单点异常直接误判。
 * 每日重置基准：凌晨 4:00（Asia/Shanghai）
 * 周重置基准：周一 4:00
 */

import { getDailyResetStart } from './time.js';
import { INITIAL_RESOURCES, MAX_LEVEL, MAX_STAMINA_OVERFLOW } from '../config/game.config.js';
import { SYSTEM_MAILS } from '../services/mailCatalog.js';

export const VERDICT = {
  CLEAN: 'clean',
  SUSPICIOUS: 'suspicious',
  SEVERE: 'severe',
};

// 每日产出上限（保守估算，留较大余量防误判）
const DAILY_GOLD_CAP = 100_000;       // 包含金币副本、兑换码及其他奖励
const DAILY_FOOD_CAP = 200;           // 正常每日约 20-60
const DAILY_TRAINING_TICKETS_CAP = 50;
const DAILY_CRYSTALS_CAP = 1_000;     // 包含模拟宇宙通关及周常奖励
const DAILY_BATTLES_CAP = 50;         // 体力 240 / 10 = 24 场，3× 余量
const DAILY_TRAINING_CAP = 30;
const DAILY_CHAT_CAP = 30;

// 体力有实际游戏上限；其他可长期囤积的资源按账号产出估算。
const ABS_STAMINA_MAX = MAX_STAMINA_OVERFLOW * 2; // 正常上限 2400，2× 才触发

/**
 * 计算账号存活的"游戏天数"（按 4:00 重置周期）
 * @param {number} createdAt - 账号创建时间戳
 * @param {number} nowTs - 当前时间戳
 * @returns {number} 天数（最少 1）
 */
function accountAgeDays(createdAt, nowTs) {
  if (!createdAt || createdAt <= 0) return 1;
  const createdReset = getDailyResetStart(createdAt);
  const nowReset = getDailyResetStart(nowTs);
  const days = Math.floor((nowReset - createdReset) / (24 * 60 * 60 * 1000)) + 1;
  return Math.max(1, days);
}

/**
 * 检查单个资源是否超出合理范围
 * @returns {{ verdict, reason, fatal?: boolean }}
 */
function checkResource(name, value, dailyCap, ageDays, claimedMailRewards) {
  if (!Number.isSafeInteger(value) || value < 0) {
    return { verdict: VERDICT.SUSPICIOUS, reason: `${name} 值非法: ${value}` };
  }
  const guaranteed = (INITIAL_RESOURCES[name] || 0) + (claimedMailRewards[name] || 0);
  const lifetimeCap = dailyCap * ageDays;
  // 超过存活期产出 8× 才判 SEVERE，进一步降低误判
  if (value > guaranteed + lifetimeCap * 8) {
    return { verdict: VERDICT.SEVERE, reason: `${name}=${value} 超过存活期产出上限 ${guaranteed + lifetimeCap * 8}` };
  }
  // 超过 3× 记录 SUSPICIOUS
  if (value > guaranteed + lifetimeCap * 3) {
    return { verdict: VERDICT.SUSPICIOUS, reason: `${name}=${value} 超过存活期产出 3× 上限 ${guaranteed + lifetimeCap * 3}` };
  }
  return { verdict: VERDICT.CLEAN, reason: null };
}

/**
 * 检查宠物进度合理性
 */
function checkPetProgress(pet, ageDays, nowTs) {
  const issues = [];

  // 等级上限
  if (pet.level > MAX_LEVEL) {
    issues.push({ verdict: VERDICT.SEVERE, reason: `宠物等级 ${pet.level} 超过上限 ${MAX_LEVEL}`, fatal: true });
  }

  // 战斗次数：每日最多 DAILY_BATTLES_CAP 场
  const maxBattles = DAILY_BATTLES_CAP * ageDays;
  if (pet.battleCount > maxBattles * 8) {
    issues.push({ verdict: VERDICT.SEVERE, reason: `战斗次数 ${pet.battleCount} 超过存活期上限 ${maxBattles * 8}` });
  }

  // 训练次数
  const maxTraining = DAILY_TRAINING_CAP * ageDays;
  if (pet.trainingCount > maxTraining * 8) {
    issues.push({ verdict: VERDICT.SEVERE, reason: `训练次数 ${pet.trainingCount} 超过存活期上限 ${maxTraining * 8}` });
  }

  // 聊天次数
  const maxChat = DAILY_CHAT_CAP * ageDays;
  if (pet.chatCount > maxChat * 8) {
    issues.push({ verdict: VERDICT.SEVERE, reason: `聊天次数 ${pet.chatCount} 超过存活期上限 ${maxChat * 8}` });
  }

  // 陪伴天数不能超过账号存活天数
  if (pet.companionDays > ageDays * 4) {
    issues.push({ verdict: VERDICT.SEVERE, reason: `陪伴天数 ${pet.companionDays} 超过账号存活天数 ${ageDays} 的 4 倍` });
  }

  // 亲密度：每次聊天/喂食约 +1~5，上限按聊天+喂食次数估算
  const maxIntimacy = (DAILY_CHAT_CAP + 20) * ageDays * 5 * 3; // 3× 余量
  if (pet.intimacy > maxIntimacy * 2) {
    issues.push({ verdict: VERDICT.SEVERE, reason: `亲密度 ${pet.intimacy} 超过存活期上限 ${maxIntimacy * 2}` });
  }

  // 宠物创建时间不能早于账号创建时间（允许 1 天误差）
  if (pet.createdAt && pet.createdAt < nowTs - ageDays * 24 * 60 * 60 * 1000 - 86400000) {
    issues.push({ verdict: VERDICT.SUSPICIOUS, reason: `宠物创建时间早于账号存活期` });
  }

  return issues;
}

/**
 * 主校验入口
 * @param {object} saveData - 已 normalize 的存档
 * @param {number} nowTs - 当前时间戳（默认 Date.now()）
 * @returns {{ verdict: string, reasons: string[] }}
 */
export function validateSave(saveData, nowTs = Date.now()) {
  const reasons = [];
  const suspiciousReasons = [];
  const severeReasons = [];
  const fatalReasons = [];

  function record(result) {
    if (!result || result.verdict === VERDICT.CLEAN) return;
    reasons.push(result.reason);
    if (result.verdict === VERDICT.SEVERE) {
      severeReasons.push(result.reason);
      if (result.fatal) fatalReasons.push(result.reason);
    } else if (result.verdict === VERDICT.SUSPICIOUS) {
      suspiciousReasons.push(result.reason);
    }
  }

  const player = saveData?.player;
  if (!player) return { verdict: VERDICT.SEVERE, reasons: ['存档缺少 player 字段'] };

  const createdAt = player.createdAt || nowTs;
  const ageDays = accountAgeDays(createdAt, nowTs);
  const res = player.resources || {};

  // 邮箱奖励可以在创建账号当天一次性领取，不受日常产出节奏限制。
  const claimedMailRewards = {};
  for (const mail of SYSTEM_MAILS) {
    if (!saveData.mailbox?.claimed?.[mail.id]) continue;
    for (const [key, amount] of Object.entries(mail.rewards || {})) {
      claimedMailRewards[key] = (claimedMailRewards[key] || 0) + amount;
    }
  }

  // 资源校验
  record(checkResource('gold', res.gold, DAILY_GOLD_CAP, ageDays, claimedMailRewards));
  record(checkResource('food', res.food, DAILY_FOOD_CAP, ageDays, claimedMailRewards));
  record(checkResource('trainingTickets', res.trainingTickets, DAILY_TRAINING_TICKETS_CAP, ageDays, claimedMailRewards));
  record(checkResource('crystals', res.crystals, DAILY_CRYSTALS_CAP, ageDays, claimedMailRewards));

  // 体力：绝对上限 ABS_STAMINA_MAX（不按天算，因为可以囤积）
  if (typeof res.stamina === 'number' && res.stamina > ABS_STAMINA_MAX) {
    record({ verdict: VERDICT.SEVERE, reason: `体力 ${res.stamina} 超过绝对上限 ${ABS_STAMINA_MAX}` });
  }

  // 多个关键资源同时出现相同高值，通常是手工批量改档痕迹
  const patternedKeys = [
    'gold',
    'food',
    'trainingTickets',
    'crystals',
    'evolutionStones',
    'skillBooks',
    'mythicFragments',
    'bossTokens',
    'chests',
    'potions',
    'lightConeCores',
    'divineSigils',
  ];
  const highPattern = patternedKeys
    .map(key => Number(res[key] || 0))
    .filter(value => Number.isFinite(value) && value >= 9999);
  if (highPattern.length >= 4) {
    const counts = new Map();
    for (const value of highPattern) counts.set(value, (counts.get(value) || 0) + 1);
    const repeated = [...counts.entries()].find(([, count]) => count >= 4);
    if (repeated) {
      record({
        verdict: VERDICT.SEVERE,
        reason: `多个关键资源同时出现相同高值 ${repeated[0]}（${repeated[1]}项），存在批量改档特征`,
      });
    }
  }

  // 登录天数不能超过账号存活天数
  if (player.totalLoginDays > ageDays * 1.1 + 5) {
    record({ verdict: VERDICT.SUSPICIOUS, reason: `登录天数 ${player.totalLoginDays} 超过账号存活天数 ${ageDays}` });
  }

  // 宠物校验
  const pets = saveData.pets || [];
  if (pets.length === 0) {
    record({ verdict: VERDICT.SEVERE, reason: '存档没有宠物', fatal: true });
  }
  for (const pet of pets) {
    const petIssues = checkPetProgress(pet, ageDays, nowTs);
    for (const issue of petIssues) record(issue);
  }

  // 时间戳合理性：lastExitTime 不能在未来
  if (saveData.lastExitTime && saveData.lastExitTime > nowTs + 60 * 1000) {
    record({ verdict: VERDICT.SUSPICIOUS, reason: `lastExitTime 在未来` });
  }

  // 账号创建时间不能在未来
  if (createdAt > nowTs + 60 * 1000) {
    record({ verdict: VERDICT.SEVERE, reason: `账号创建时间在未来`, fatal: true });
  }

  let verdict = VERDICT.CLEAN;
  if (fatalReasons.length > 0 || severeReasons.length >= 2) {
    verdict = VERDICT.SEVERE;
  } else if (severeReasons.length > 0 || suspiciousReasons.length > 0) {
    verdict = VERDICT.SUSPICIOUS;
  }

  return { verdict, reasons };
}
