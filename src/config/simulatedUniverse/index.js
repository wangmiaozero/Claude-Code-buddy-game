/**
 * 模拟宇宙 — 配置汇总入口
 */
export { BLESSINGS_BY_PATH, ALL_BLESSINGS, getBlessingById, getBlessingsForPath, BLESSING_TIERS } from './blessings.js';
export { CURIOS, getCurioById, getCuriosByCategory, pickRandomCurios, CURIO_CATEGORY } from './curios.js';
export { PATH_RESONANCE, getResonance, isResonanceUnlocked, isResonanceEnhanced, RESONANCE_UNLOCK_COUNT, RESONANCE_ENHANCE_COUNT } from './resonance.js';
export { SU_EVENTS, pickRandomEvent, getEventById } from './events.js';
export { NODE_TYPES, NODE_META, generateNodeMap, getCurrentNode, markNodeCompleted, getProgress } from './nodeMap.js';
export { SU_REWARD_TABLES, PLANAR_ORNAMENT_SETS, WEEKLY_SCORE_MILESTONES, WEEKLY_SCORE_CAP, getClaimableMilestones } from './rewards.js';
