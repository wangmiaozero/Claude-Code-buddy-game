/**
 * 模拟宇宙 — 难度系统（v1.0.60）
 *
 * 每一档难度都会真实作用于：
 *   · 敌人 HP / ATK / DEF / 韧性（makeEnemy 里按难度缩放）
 *   · 每个世界的战斗 / 精英 / Boss 节点压力（enemyCount 放大）
 *   · 节点与通关奖励（RewardService 里按难度倍乘）
 *   · 祝福出现稀有/核心档位的概率（BlessingService 里累加 blessingTierUp）
 *   · 商店/奇物掉落权重（curioTierUp，作为奇物稀有概率偏置）
 */

export const SU_DIFFICULTY_IDS = {
  I: 'I',
  II: 'II',
  III: 'III',
  IV: 'IV',
};

export const SU_DIFFICULTIES = {
  I: {
    id: 'I',
    label: '难度 I',
    shortLabel: 'I',
    description: '基础体验：敌人不缩放，奖励常规，祝福权重正常',
    enemyLevelBonus: 0,
    enemyHpMult: 1.00,
    enemyAtkMult: 1.00,
    enemyDefMult: 1.00,
    enemyToughnessMult: 1.00,
    enemyCountBonus: 0,
    eliteCountBonus: 0,
    bossScaleMult: 1.00,
    rewardMult: 1.00,
    suPointMult: 1.00,
    blessingTierUp: 0.00,
    curioTierUp: 0.00,
    planarDropBonus: 0.00,
  },
  II: {
    id: 'II',
    label: '难度 II',
    shortLabel: 'II',
    description: '标准难度：敌人 +25% HP/ATK，奖励 +25%，祝福/奇物品质 +8%',
    enemyLevelBonus: 5,
    enemyHpMult: 1.25,
    enemyAtkMult: 1.25,
    enemyDefMult: 1.10,
    enemyToughnessMult: 1.10,
    enemyCountBonus: 0,
    eliteCountBonus: 0,
    bossScaleMult: 1.30,
    rewardMult: 1.25,
    suPointMult: 1.25,
    blessingTierUp: 0.08,
    curioTierUp: 0.08,
    planarDropBonus: 0.10,
  },
  III: {
    id: 'III',
    label: '难度 III',
    shortLabel: 'III',
    description: '高阶挑战：敌人 +60% HP/ATK，精英额外 +1，奖励 +60%，祝福品质 +15%',
    enemyLevelBonus: 10,
    enemyHpMult: 1.60,
    enemyAtkMult: 1.60,
    enemyDefMult: 1.20,
    enemyToughnessMult: 1.20,
    enemyCountBonus: 0,
    eliteCountBonus: 1,
    bossScaleMult: 1.70,
    rewardMult: 1.60,
    suPointMult: 1.60,
    blessingTierUp: 0.15,
    curioTierUp: 0.15,
    planarDropBonus: 0.20,
  },
  IV: {
    id: 'IV',
    label: '难度 IV',
    shortLabel: 'IV',
    description: '极限难度：敌人 ×2 HP/ATK，精英/Boss 额外强化，奖励 ×2，祝福品质 +25%',
    enemyLevelBonus: 15,
    enemyHpMult: 2.00,
    enemyAtkMult: 2.00,
    enemyDefMult: 1.30,
    enemyToughnessMult: 1.30,
    enemyCountBonus: 1,
    eliteCountBonus: 1,
    bossScaleMult: 2.20,
    rewardMult: 2.00,
    suPointMult: 2.00,
    blessingTierUp: 0.25,
    curioTierUp: 0.25,
    planarDropBonus: 0.35,
  },
};

export const DEFAULT_DIFFICULTY_ID = SU_DIFFICULTY_IDS.I;

export function getDifficulty(id) {
  return SU_DIFFICULTIES[id] || SU_DIFFICULTIES[DEFAULT_DIFFICULTY_ID];
}

export function listDifficulties() {
  return [
    SU_DIFFICULTIES.I,
    SU_DIFFICULTIES.II,
    SU_DIFFICULTIES.III,
    SU_DIFFICULTIES.IV,
  ];
}
