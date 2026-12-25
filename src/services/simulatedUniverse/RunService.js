/**
 * 模拟宇宙 — Run 生命周期管理
 * 负责创建/推进/结束一次宇宙探索
 */
import { generateNodeMap, getCurrentNode, markNodeCompleted, getProgress } from '../../config/simulatedUniverse/nodeMap.js';
import { aggregateBlessingEffects, countBlessingsByPath } from './BlessingService.js';
import { aggregateCurioEffects } from './CurioService.js';
import { isResonanceUnlocked, isResonanceEnhanced } from '../../config/simulatedUniverse/resonance.js';
import { DEFAULT_DIFFICULTY_ID, getDifficulty } from '../../config/simulatedUniverse/difficulty.js';

/**
 * 创建一次新的 run
 * @param {string} chosenPath - 选择的命途
 * @param {Object} curioEffects - 已有奇物效果（用于 extraNode）
 * @param {Object} [opts] - 额外参数
 * @param {string} [opts.difficultyId] - 难度 ID（默认 I）
 */
export function createRun(chosenPath, curioEffects = {}, opts = {}) {
  const extraNode = curioEffects.extraNode || 0;
  const nodeMap = generateNodeMap({ extraNodePerWorld: extraNode });
  const difficultyId = opts.difficultyId || DEFAULT_DIFFICULTY_ID;
  return {
    chosenPath,
    difficultyId,
    blessings: [],
    curios: [],
    nodeMap,
    gold: 300,  // run 内金币（用于交易节点）
    totalSuPoints: 0,
    rewardExp: 0,
    rewardItems: [],
    carryState: null,
    eventsSeen: [],
    tempBuffs: {},
    resonanceUsedThisBattle: false,
    startedAt: Date.now(),
  };
}

/** 获取 run 的难度配置（兼容旧存档：无 difficultyId 视为 I） */
export function getRunDifficulty(run) {
  return getDifficulty(run?.difficultyId || DEFAULT_DIFFICULTY_ID);
}

/** 获取 run 当前状态摘要 */
export function getRunSummary(run) {
  const progress = getProgress(run.nodeMap);
  const pathCounts = countBlessingsByPath(run.blessings);
  const chosenPathCount = pathCounts[run.chosenPath] || 0;
  const difficulty = getRunDifficulty(run);
  return {
    chosenPath: run.chosenPath,
    difficultyId: difficulty.id,
    difficultyLabel: difficulty.label,
    blessingCount: run.blessings.length,
    curioCount: run.curios.length,
    progress,
    currentNode: getCurrentNode(run.nodeMap),
    gold: run.gold,
    totalSuPoints: run.totalSuPoints,
    resonanceUnlocked: isResonanceUnlocked(chosenPathCount),
    resonanceEnhanced: isResonanceEnhanced(chosenPathCount),
    chosenPathBlessingCount: chosenPathCount,
  };
}

/** 聚合 run 内所有 buff（祝福 + 奇物 + 临时 buff） */
export function aggregateRunBuffs(run) {
  const curioEff = aggregateCurioEffects(run.curios);
  const blessingEff = aggregateBlessingEffects(run.blessings, curioEff.blessingAmp || 0);
  // 合并临时 buff
  const temp = run.tempBuffs || {};
  const merged = { ...blessingEff };
  for (const [k, v] of Object.entries(temp)) {
    if (typeof v === 'number') merged[k] = (merged[k] || 0) + v;
  }
  return { blessingEffects: merged, curioEffects: curioEff };
}

/** 添加祝福到 run */
export function addBlessing(run, blessing) {
  return { ...run, blessings: [...run.blessings, blessing] };
}

/** 添加奇物到 run */
export function addCurio(run, curio) {
  return { ...run, curios: [...run.curios, curio] };
}

/** 添加临时 buff */
export function addTempBuff(run, key, value) {
  return { ...run, tempBuffs: { ...run.tempBuffs, [key]: (run.tempBuffs[key] || 0) + value } };
}

/** 增减 run 内金币 */
export function adjustRunGold(run, delta) {
  return { ...run, gold: Math.max(0, run.gold + delta) };
}

/** 增加积分 */
export function addSuPoints(run, points) {
  return { ...run, totalSuPoints: (run.totalSuPoints || 0) + points };
}

/** 节点奖励暂存在探索记录，完成或结束探索时发放永久奖励。 */
export function recordNodeReward(run, reward) {
  return {
    ...adjustRunGold(addSuPoints(run, reward.suPoints), reward.gold),
    rewardExp: (run.rewardExp || 0) + reward.exp,
    rewardItems: [...(run.rewardItems || []), ...reward.items],
  };
}

/** 标记节点完成 */
export function completeNode(run, worldIndex, nodeIndex) {
  return { ...run, nodeMap: markNodeCompleted(run.nodeMap, worldIndex, nodeIndex) };
}

/** 更新 carry state */
export function updateCarry(run, carry) {
  return { ...run, carryState: carry };
}
