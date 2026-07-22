/**
 * 模拟宇宙 — 服务汇总入口
 */
export { createRun, getRunSummary, aggregateRunBuffs, addBlessing, addCurio, addTempBuff, adjustRunGold, addSuPoints, completeNode, updateCarry } from './RunService.js';
export { generateBlessingChoices, aggregateBlessingEffects, countBlessingsByPath, getRandomBlessing } from './BlessingService.js';
export { aggregateCurioEffects, rollCurio, generateShopCurios } from './CurioService.js';
export { buildSuBattleOverrides, runSuBattle, runSuBossBattle } from './BattleAdapter.js';
export { calculateNodeReward, calculateClearReward, generatePlanarOrnament } from './RewardService.js';
export { createSimUniverseState, currentSuPeriodKey, ensureSuPeriod, addWeeklyScore, claimMilestone, recordRunComplete, setActiveRun, clearActiveRun } from './StateService.js';
