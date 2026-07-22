/**
 * 模拟宇宙 — 命途回响 & 构音
 * 祝福数量达阈值解锁回响（真实战斗技能）
 * 构音 = 回响升级（更多祝福 → 更强效果）
 */
import { PATH_IDS } from '../paths.config.js';

/** 回响解锁阈值 */
export const RESONANCE_UNLOCK_COUNT = 5;
/** 构音升级阈值 */
export const RESONANCE_ENHANCE_COUNT = 8;

/**
 * 回响定义
 * - skill: 战斗中可释放的技能参数
 * - enhanced: 构音升级后的增强参数
 */
export const PATH_RESONANCE = {
  [PATH_IDS.destruction]: {
    id: 'reso_destruction',
    name: '毁灭回响·灭世',
    desc: '对全体敌人造成攻击力 120% 伤害，HP<50% 时伤害翻倍',
    skill: { damageMult: 1.2, isAoe: true, lowHpDoubleDmg: true },
    enhanced: {
      name: '毁灭回响·终焉灭世',
      desc: '伤害提升至 180%，击杀后回复 20% HP',
      damageMult: 1.8, killHealPct: 0.20,
    },
  },
  [PATH_IDS.hunt]: {
    id: 'reso_hunt',
    name: '巡猎回响·疾影',
    desc: '对单体造成攻击力 200% 伤害并行动提前 100%',
    skill: { damageMult: 2.0, isSingle: true, advancePct: 1.0 },
    enhanced: {
      name: '巡猎回响·极速疾影',
      desc: '伤害提升至 280%，额外追击一次（80% 伤害）',
      damageMult: 2.8, extraHitMult: 0.8,
    },
  },
  [PATH_IDS.erudition]: {
    id: 'reso_erudition',
    name: '智识回响·超新星',
    desc: '对全体敌人造成攻击力 150% 伤害，削韧 +50%',
    skill: { damageMult: 1.5, isAoe: true, toughnessMultBonus: 0.5 },
    enhanced: {
      name: '智识回响·星海轰击',
      desc: '伤害提升至 220%，击破后额外造成 30% 击破伤害',
      damageMult: 2.2, breakBonusDmg: 0.3,
    },
  },
  [PATH_IDS.harmony]: {
    id: 'reso_harmony',
    name: '同谐回响·协奏曲',
    desc: '全队攻击 +25%、速度 +15%，持续 3 回合',
    skill: { isTeamBuff: true, atkPct: 0.25, spdPct: 0.15, duration: 3 },
    enhanced: {
      name: '同谐回响·交响乐章',
      desc: '额外全队暴击率 +12%、暴伤 +20，恢复 4 SP',
      critRate: 0.12, critDmg: 20, spRestore: 4,
    },
  },
  [PATH_IDS.nihility]: {
    id: 'reso_nihility',
    name: '虚无回响·蚀灭',
    desc: '引爆全体敌人所有 DoT，造成 150% 引爆伤害',
    skill: { detonateAll: true, detonateMult: 1.5 },
    enhanced: {
      name: '虚无回响·终末蚀灭',
      desc: '引爆倍率提升至 220%，引爆后附加 2 层裂伤',
      detonateMult: 2.2, applyBleedStacks: 2,
    },
  },
  [PATH_IDS.preservation]: {
    id: 'reso_preservation',
    name: '存护回响·绝对防御',
    desc: '全队获得 40% 最大 HP 护盾，持续 3 回合',
    skill: { isTeamShield: true, shieldPct: 0.40, duration: 3 },
    enhanced: {
      name: '存护回响·不灭堡垒',
      desc: '护盾提升至 60%，护盾存在时全队减伤 15%',
      shieldPct: 0.60, dmgReduction: 0.15,
    },
  },
  [PATH_IDS.abundance]: {
    id: 'reso_abundance',
    name: '丰饶回响·生命之树',
    desc: '全队恢复 35% 最大 HP，清除所有减益',
    skill: { isTeamHeal: true, healPct: 0.35, cleanseAll: true },
    enhanced: {
      name: '丰饶回响·永恒之泉',
      desc: '治疗提升至 50%，额外恢复 20 能量',
      healPct: 0.50, energyRestore: 20,
    },
  },
  [PATH_IDS.remembrance]: {
    id: 'reso_remembrance',
    name: '记忆回响·绝对零度',
    desc: '冻结全体敌人 2 回合，造成攻击力 80% 冰伤',
    skill: { isAoe: true, damageMult: 0.8, freezeDuration: 2 },
    enhanced: {
      name: '记忆回响·永冻纪元',
      desc: '冻结 3 回合，伤害提升至 130%，冻结解除时碎冰',
      damageMult: 1.3, freezeDuration: 3, shatterOnThaw: true,
    },
  },
};

/** 获取回响信息 */
export function getResonance(pathId) {
  return PATH_RESONANCE[pathId] || null;
}

/** 判断是否解锁回响 */
export function isResonanceUnlocked(blessingCount) {
  return blessingCount >= RESONANCE_UNLOCK_COUNT;
}

/** 判断是否已构音升级 */
export function isResonanceEnhanced(blessingCount) {
  return blessingCount >= RESONANCE_ENHANCE_COUNT;
}
