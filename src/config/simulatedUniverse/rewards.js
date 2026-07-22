/**
 * 模拟宇宙 — 奖励表 & 周常积分 & 位面饰品
 */

/** 沉浸奖励：通关/精英/Boss 后的奖励池 */
export const SU_REWARD_TABLES = {
  battle: {
    gold: [30, 60],
    exp: [20, 40],
    suPoints: 50,
  },
  elite: {
    gold: [80, 150],
    exp: [50, 80],
    suPoints: 120,
    curioChance: 0.40,
    planarChance: 0.20,
  },
  boss: {
    gold: [200, 400],
    exp: [100, 200],
    suPoints: 300,
    curioChance: 0.60,
    planarChance: 0.60,
    blessingReward: true,
  },
  event: {
    suPoints: 30,
  },
  rest: {
    suPoints: 10,
  },
  trade: {
    suPoints: 20,
  },
};

/** 位面饰品套装（产出到 orb / rope 槽位） */
export const PLANAR_ORNAMENT_SETS = [
  {
    id: 'planar_space_station',
    name: '太空封印站',
    bonus2: '攻击力 +12%，速度 > 120 时攻击力额外 +12%',
    statBonus: { atkPct: 0.12 },
    conditionalBonus: { stat: 'spd', threshold: 120, atkPct: 0.12 },
  },
  {
    id: 'planar_fleet',
    name: '不老者的仙舟',
    bonus2: '最大 HP +12%，速度 > 120 时全队攻击 +8%',
    statBonus: { hpPct: 0.12 },
    conditionalBonus: { stat: 'spd', threshold: 120, teamAtkPct: 0.08 },
  },
  {
    id: 'planar_belobog',
    name: '筑城者的贝洛伯格',
    bonus2: '防御力 +15%，效果命中 > 50% 时防御额外 +15%',
    statBonus: { defPct: 0.15 },
    conditionalBonus: { stat: 'effectHit', threshold: 0.5, defPct: 0.15 },
  },
  {
    id: 'planar_vonwacq',
    name: '翁瓦克的停泊点',
    bonus2: '能量恢复效率 +5%，速度 > 120 时行动提前 40%',
    statBonus: { energyRegenPct: 0.05 },
    conditionalBonus: { stat: 'spd', threshold: 120, advancePct: 0.40 },
  },
  {
    id: 'planar_talia',
    name: '泰利亚的星宫',
    bonus2: '击破特攻 +16%，速度 > 145 时击破特攻额外 +20%',
    statBonus: { breakDmgPct: 0.16 },
    conditionalBonus: { stat: 'spd', threshold: 145, breakDmgPct: 0.20 },
  },
  {
    id: 'planar_penacony',
    name: '匹诺康尼的美梦',
    bonus2: '能量恢复效率 +5%，与装备者同属性队友伤害 +10%',
    statBonus: { energyRegenPct: 0.05 },
    conditionalBonus: { sameElementTeamDmg: 0.10 },
  },
];

/** 周常积分阶段奖励 */
export const WEEKLY_SCORE_MILESTONES = [
  { score: 200,  reward: { gold: 500 } },
  { score: 500,  reward: { gold: 800, crystals: 50 } },
  { score: 1000, reward: { gold: 1200, crystals: 100, starRailPass: 1 } },
  { score: 1800, reward: { gold: 1500, crystals: 150, skillBooks: 3 } },
  { score: 2800, reward: { gold: 2000, crystals: 200, starRailPass: 1, relicDust: 500 } },
  { score: 4000, reward: { gold: 3000, crystals: 300, starRailSpecialPass: 1, lightConeCores: 3 } },
];

/** 最大周积分 */
export const WEEKLY_SCORE_CAP = 5000;

/** 获取已达成但未领取的里程碑 */
export function getClaimableMilestones(currentScore, claimedIndices = []) {
  return WEEKLY_SCORE_MILESTONES
    .map((m, i) => ({ ...m, index: i }))
    .filter(m => currentScore >= m.score && !claimedIndices.includes(m.index));
}
