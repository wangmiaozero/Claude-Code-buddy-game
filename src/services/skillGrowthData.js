/**
 * 技能成长静态数据：专精配置 + 稀有度成本倍率
 */

export const SKILL_MAX_LEVEL = 5;
export const SPECIALIZATION_UNLOCK_LEVEL = 40;

export const SPECIALIZATIONS = {
  balanced: {
    id: 'balanced', name: '均衡专精', shortName: '均衡',
    desc: '保持稳定输出与生存，不额外偏科。',
    bonuses: { hpPct: 0, atkPct: 0, defPct: 0, spdPct: 0, critFlat: 0, skillDamage: 0, ultimateDamage: 0, healPower: 0, shieldPower: 0, ailmentChance: 0, debuffPower: 0, startingMp: 0, skillMpRegenFlat: 0 },
    focus: ['稳定', '通用', '泛用性'],
  },
  burst: {
    id: 'burst', name: '爆发专精', shortName: '爆发',
    desc: '压低回合数，主动技和终极技伤害更高，适合速杀与 Boss 压血。',
    bonuses: { hpPct: -0.04, atkPct: 0.12, defPct: -0.04, spdPct: 0, critFlat: 6, skillDamage: 0.14, ultimateDamage: 0.22, healPower: -0.1, shieldPower: -0.1, ailmentChance: 0, debuffPower: 0, startingMp: 5, skillMpRegenFlat: 0 },
    focus: ['双暴', '攻击%', '终极技倍率'],
  },
  sustain: {
    id: 'sustain', name: '续航专精', shortName: '续航',
    desc: '提高坦度、治疗和护盾收益，适合长线副本与连续战斗。',
    bonuses: { hpPct: 0.12, atkPct: -0.05, defPct: 0.12, spdPct: 0, critFlat: 0, skillDamage: -0.04, ultimateDamage: 0, healPower: 0.22, shieldPower: 0.25, ailmentChance: 0, debuffPower: 0, startingMp: 0, skillMpRegenFlat: 0 },
    focus: ['生命%', '防御%', '治疗/护盾'],
  },
  control: {
    id: 'control', name: '控场专精', shortName: '控场',
    desc: '强化眩晕、灼烧、中毒和减益命中，适合打多阶段 Boss 和高压战。',
    bonuses: { hpPct: 0, atkPct: -0.03, defPct: 0, spdPct: 0.08, critFlat: 0, skillDamage: 0.03, ultimateDamage: 0.05, healPower: 0, shieldPower: 0, ailmentChance: 0.2, debuffPower: 0.18, startingMp: 0, skillMpRegenFlat: 3 },
    focus: ['速度', '效果命中', '控制链'],
  },
  tempo: {
    id: 'tempo', name: '节奏专精', shortName: '节奏',
    desc: '更快起手、更快循环技能，适合多动和连战滚雪球。',
    bonuses: { hpPct: 0, atkPct: 0.05, defPct: 0, spdPct: 0.14, critFlat: 3, skillDamage: 0.06, ultimateDamage: 0.08, healPower: 0, shieldPower: 0, ailmentChance: 0.05, debuffPower: 0.05, startingMp: 10, skillMpRegenFlat: 5 },
    focus: ['速度', '技能循环', '起手节奏'],
  },
};

export const RARITY_COST_MULTIPLIER = {
  common: 1.0, rare: 1.15, sr: 1.35,
  epic: 1.6, legendary: 1.9, mythic: 2.2,
};
