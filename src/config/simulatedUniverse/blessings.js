/**
 * 模拟宇宙 — 命途祝福定义
 * 每个命途 5-6 条祝福，分 normal / rare / core 三档
 * effects 字段在战斗前聚合到 battleCtx.suBuffs
 */
import { PATH_IDS } from '../paths.config.js';

const T = { NORMAL: 'normal', RARE: 'rare', CORE: 'core' };

/* ---------- 毁灭 ---------- */
const destruction = [
  { id: 'dest_fury', name: '毁灭之怒', tier: T.NORMAL, desc: '攻击力 +12%', effects: { atkPct: 0.12 } },
  { id: 'dest_crit', name: '暴怒一击', tier: T.NORMAL, desc: '暴击率 +8%', effects: { critRate: 0.08 } },
  { id: 'dest_break', name: '裂地重击', tier: T.NORMAL, desc: '击破特攻 +15%', effects: { breakDmgBonus: 0.15 } },
  { id: 'dest_lowHp', name: '背水一战', tier: T.RARE, desc: 'HP<50% 时伤害 +25%', effects: { lowHpDmg: 0.25 } },
  { id: 'dest_counter', name: '以血还血', tier: T.RARE, desc: '受击后反击，造成攻击力 40% 伤害', effects: { counterPct: 0.40 } },
  { id: 'dest_ult_lifesteal', name: '终焉饮血', tier: T.RARE, desc: '终结技命中后回复 20% 造成伤害为 HP', effects: { ultLifesteal: 0.20 } },
  { id: 'dest_burst', name: '终焉爆发', tier: T.CORE, desc: '终结技伤害 +35%，击杀回能 +15', effects: { ultDmgBonus: 0.35, ultKillEnergy: 15 } },
];

/* ---------- 巡猎 ---------- */
const hunt = [
  { id: 'hunt_spd', name: '疾风步', tier: T.NORMAL, desc: '速度 +10%', effects: { spdPct: 0.10 } },
  { id: 'hunt_follow', name: '追猎本能', tier: T.NORMAL, desc: '追击伤害 +20%', effects: { followUpDmg: 0.20 } },
  { id: 'hunt_single', name: '单体狙击', tier: T.NORMAL, desc: '单体目标伤害 +12%', effects: { singleTargetDmg: 0.12 } },
  { id: 'hunt_extra', name: '连环追击', tier: T.RARE, desc: '攻击后 30% 概率追加一次普攻', effects: { extraAtkChance: 0.30 } },
  { id: 'hunt_crit', name: '致命猎手', tier: T.RARE, desc: '暴击伤害 +25%', effects: { critDmg: 25 } },
  { id: 'hunt_followup_crit', name: '尾随的利爪', tier: T.RARE, desc: '追击暴击率 +20%，追击暴伤 +15', effects: { followUpCritRate: 0.20, followUpCritDmg: 15 } },
  { id: 'hunt_rush', name: '猎杀时刻', tier: T.CORE, desc: '击杀后行动提前 50%，攻击 +15%', effects: { killAdvance: 0.50, atkPct: 0.15 } },
];

/* ---------- 智识 ---------- */
const erudition = [
  { id: 'erud_aoe', name: '博学之光', tier: T.NORMAL, desc: '群攻伤害 +15%', effects: { aoeDmg: 0.15 } },
  { id: 'erud_sp', name: '知识涌泉', tier: T.NORMAL, desc: '战技消耗 SP -1', effects: { spDiscount: 1 } },
  { id: 'erud_energy', name: '真理共振', tier: T.NORMAL, desc: '每次战技后 +8 能量', effects: { skillEnergy: 8 } },
  { id: 'erud_chain', name: '连锁反应', tier: T.RARE, desc: '击杀后对相邻敌人造成 30% 溅射', effects: { splashOnKill: 0.30 } },
  { id: 'erud_weak', name: '弱点洞察', tier: T.RARE, desc: '攻击弱点属性时伤害额外 +20%', effects: { weakDmg: 0.20 } },
  { id: 'erud_followup_count', name: '神君召集', tier: T.RARE, desc: '追击次数上限 +1，追击伤害 +10%', effects: { followUpExtraCount: 1, followUpDmg: 0.10 } },
  { id: 'erud_nova', name: '超新星', tier: T.CORE, desc: '终结技变为全体攻击，伤害 +20%', effects: { ultAoe: true, ultDmgBonus: 0.20 } },
];

/* ---------- 同谐 ---------- */
const harmony = [
  { id: 'harm_atk', name: '协奏之力', tier: T.NORMAL, desc: '全队攻击 +10%', effects: { teamAtkPct: 0.10 } },
  { id: 'harm_spd', name: '节拍加速', tier: T.NORMAL, desc: '全队速度 +8%', effects: { teamSpdPct: 0.08 } },
  { id: 'harm_ult_dmg', name: '奏鸣强音', tier: T.NORMAL, desc: '全队终结技伤害 +12%', effects: { teamUltDmgBonus: 0.12 } },
  { id: 'harm_sp', name: '灵感迸发', tier: T.RARE, desc: '每回合开始 +1 SP', effects: { spPerTurn: 1 } },
  { id: 'harm_crit', name: '共鸣暴击', tier: T.RARE, desc: '全队暴击率 +6%，暴伤 +12', effects: { teamCritRate: 0.06, teamCritDmg: 12 } },
  { id: 'harm_ult_energy', name: '协奏能量', tier: T.RARE, desc: '全队初始能量 +20，终结后再 +10', effects: { teamStartEnergy: 20, teamUltEnergy: 10 } },
  { id: 'harm_encore', name: '安可', tier: T.CORE, desc: '同谐角色释放战技后，随机队友行动提前 30%', effects: { harmonyAdvance: 0.30 } },
];

/* ---------- 虚无 ---------- */
const nihility = [
  { id: 'nihi_dot', name: '腐蚀之触', tier: T.NORMAL, desc: 'DoT 伤害 +15%', effects: { dotDmgBonus: 0.15 } },
  { id: 'nihi_hit', name: '效果命中', tier: T.NORMAL, desc: '效果命中 +12%', effects: { effectHit: 0.12 } },
  { id: 'nihi_burn', name: '余烬燃烧', tier: T.NORMAL, desc: '灼烧伤害 +20%', effects: { burnDmgBonus: 0.20 } },
  { id: 'nihi_extra', name: '虚无侵蚀', tier: T.RARE, desc: '攻击时 25% 概率附加 1 层裂伤', effects: { bleedOnHit: 0.25 } },
  { id: 'nihi_detonate', name: '坍缩引爆', tier: T.RARE, desc: 'DoT 结算时额外造成 20% 引爆伤害', effects: { dotDetonate: 0.20 } },
  { id: 'nihi_wind_shear', name: '风切撕裂', tier: T.RARE, desc: '风系 DoT 层数上限 +1，伤害 +10%', effects: { dotStackCap: 1, dotDmgBonus: 0.10 } },
  { id: 'nihi_abyss', name: '深渊凝视', tier: T.CORE, desc: '敌方每层 DoT 使其受到伤害 +5%（上限 30%）', effects: { dotVuln: 0.05, dotVulnCap: 0.30 } },
];

/* ---------- 存护 ---------- */
const preservation = [
  { id: 'pres_def', name: '坚壁', tier: T.NORMAL, desc: '全队防御 +15%', effects: { teamDefPct: 0.15 } },
  { id: 'pres_shield', name: '护盾强化', tier: T.NORMAL, desc: '护盾量 +20%', effects: { shieldBonus: 0.20 } },
  { id: 'pres_hp', name: '凝血护心', tier: T.NORMAL, desc: '全队最大 HP +10%', effects: { teamHpPct: 0.10 } },
  { id: 'pres_taunt', name: '嘲讽壁垒', tier: T.RARE, desc: '存护角色受击时减伤 15%', effects: { presReduceDmg: 0.15 } },
  { id: 'pres_counter', name: '荆棘之盾', tier: T.RARE, desc: '护盾存在时反弹 20% 受到伤害', effects: { shieldReflect: 0.20 } },
  { id: 'pres_shield_atk', name: '以盾为刃', tier: T.RARE, desc: '护盾值的 15% 转化为攻击加成', effects: { shieldToAtk: 0.15 } },
  { id: 'pres_fort', name: '不动如山', tier: T.CORE, desc: '战斗开始时全队获得 25% 最大 HP 护盾', effects: { startShieldPct: 0.25 } },
];

/* ---------- 丰饶 ---------- */
const abundance = [
  { id: 'abun_heal', name: '生命之泉', tier: T.NORMAL, desc: '治疗量 +15%', effects: { healBonus: 0.15 } },
  { id: 'abun_regen', name: '回春', tier: T.NORMAL, desc: '每回合恢复 3% 最大 HP', effects: { regenPct: 0.03 } },
  { id: 'abun_shield_on_heal', name: '护泉涟漪', tier: T.NORMAL, desc: '治疗后附加等量 10% 的护盾', effects: { healToShield: 0.10 } },
  { id: 'abun_cleanse', name: '净化之风', tier: T.RARE, desc: '治疗时 40% 概率清除 1 个减益', effects: { cleanseChance: 0.40 } },
  { id: 'abun_overheal', name: '溢出生机', tier: T.RARE, desc: '过量治疗转化为护盾（上限 15% HP）', effects: { overhealShield: 0.15 } },
  { id: 'abun_revive_energy', name: '归生回潮', tier: T.RARE, desc: '复活/急救后目标获得 30 能量', effects: { reviveEnergy: 30 } },
  { id: 'abun_revive', name: '不死鸟之翼', tier: T.CORE, desc: '每场战斗首次倒下时复活并恢复 30% HP', effects: { reviveOnce: true, reviveHpPct: 0.30 } },
];

/* ---------- 记忆 ---------- */
const remembrance = [
  { id: 'remb_freeze', name: '冰封记忆', tier: T.NORMAL, desc: '冻结持续 +1 回合', effects: { freezeExtend: 1 } },
  { id: 'remb_summon', name: '忆灵强化', tier: T.NORMAL, desc: '召唤物攻击 +15%', effects: { summonAtkPct: 0.15 } },
  { id: 'remb_summon_hp', name: '忆灵坚韧', tier: T.NORMAL, desc: '召唤物 HP +25%', effects: { summonHpPct: 0.25 } },
  { id: 'remb_shatter', name: '碎冰', tier: T.RARE, desc: '冻结解除时造成 25% 攻击力伤害', effects: { shatterDmg: 0.25 } },
  { id: 'remb_echo', name: '回忆共鸣', tier: T.RARE, desc: '召唤物行动后主人获得 10 能量', effects: { summonEnergy: 10 } },
  { id: 'remb_summon_followup', name: '忆灵追击', tier: T.RARE, desc: '召唤物攻击后 40% 概率追加一次小型追击', effects: { summonFollowUpChance: 0.40 } },
  { id: 'remb_glacier', name: '永冻领域', tier: T.CORE, desc: '战斗开始时 50% 概率冻结全体敌人 1 回合', effects: { startFreezeChance: 0.50 } },
];

/** 全部祝福，按命途分组 */
export const BLESSINGS_BY_PATH = {
  [PATH_IDS.destruction]: destruction,
  [PATH_IDS.hunt]: hunt,
  [PATH_IDS.erudition]: erudition,
  [PATH_IDS.harmony]: harmony,
  [PATH_IDS.nihility]: nihility,
  [PATH_IDS.preservation]: preservation,
  [PATH_IDS.abundance]: abundance,
  [PATH_IDS.remembrance]: remembrance,
};

/** 扁平祝福表 */
export const ALL_BLESSINGS = Object.entries(BLESSINGS_BY_PATH).flatMap(
  ([path, list]) => list.map(b => ({ ...b, path })),
);

/** 按 id 查祝福 */
export function getBlessingById(id) {
  return ALL_BLESSINGS.find(b => b.id === id) || null;
}

/** 按命途 + 档位筛选 */
export function getBlessingsForPath(pathId, tier = null) {
  const list = BLESSINGS_BY_PATH[pathId] || [];
  return tier ? list.filter(b => b.tier === tier) : list;
}

export const BLESSING_TIERS = T;
