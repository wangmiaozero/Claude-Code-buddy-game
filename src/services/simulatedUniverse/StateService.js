/**
 * 模拟宇宙 — 状态管理 & 周常积分
 * 复用 time.js 的 getWeeklyResetStart
 */
import { getWeeklyResetStart } from '../../utils/time.js';
import { WEEKLY_SCORE_CAP } from '../../config/simulatedUniverse/rewards.js';

/** 创建空的模拟宇宙存档状态 */
export function createSimUniverseState() {
  return {
    periodKey: '',
    weeklyScore: 0,
    claimedMilestones: [],
    totalRuns: 0,
    bestWorldReached: 0,
    bestBossCleared: false,
    /** 当前进行中的 run（null = 无） */
    activeRun: null,
  };
}

/** 当前周期 key */
export function currentSuPeriodKey() {
  return `su_w${getWeeklyResetStart()}`;
}

/** 确保周期，过期则重置周常部分 */
export function ensureSuPeriod(saveData) {
  const key = currentSuPeriodKey();
  let su = saveData.simUniverseState || createSimUniverseState();
  if (su.periodKey === key) return { ...saveData, simUniverseState: su };
  // 新周期：保留总 runs 和最佳记录，重置周常
  return {
    ...saveData,
    simUniverseState: {
      ...createSimUniverseState(),
      periodKey: key,
      totalRuns: su.totalRuns || 0,
      bestWorldReached: su.bestWorldReached || 0,
      bestBossCleared: su.bestBossCleared || false,
    },
  };
}

/** 增加周积分（带上限） */
export function addWeeklyScore(suState, points) {
  const current = suState.weeklyScore || 0;
  return {
    ...suState,
    weeklyScore: Math.min(current + points, WEEKLY_SCORE_CAP),
  };
}

/** 领取里程碑奖励 */
export function claimMilestone(suState, milestoneIndex) {
  const claimed = [...(suState.claimedMilestones || [])];
  if (claimed.includes(milestoneIndex)) return { suState, reward: null };
  claimed.push(milestoneIndex);
  return {
    suState: { ...suState, claimedMilestones: claimed },
  };
}

/** 记录 run 完成 */
export function recordRunComplete(suState, worldReached, bossCleared) {
  return {
    ...suState,
    totalRuns: (suState.totalRuns || 0) + 1,
    bestWorldReached: Math.max(suState.bestWorldReached || 0, worldReached),
    bestBossCleared: suState.bestBossCleared || bossCleared,
  };
}

/** 保存/清除 activeRun */
export function setActiveRun(suState, run) {
  return { ...suState, activeRun: run };
}

export function clearActiveRun(suState) {
  return { ...suState, activeRun: null };
}
