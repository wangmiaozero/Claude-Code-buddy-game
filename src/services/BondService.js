/**
 * 多宠羁绊系统 — 基于元素/系列的队伍共鸣 Buff
 */

import { PET_TEMPLATES } from '../config/pets.config.js';
import { PATH_IDS, getPathForSpecies } from '../config/paths.config.js';

function battlePathOf(pet) {
  return pet.battlePath || getPathForSpecies(pet.speciesId);
}

// ── 羁绊定义 ──────────────────────────────────────────────────────────────────

const BOND_RULES = [
  // 元素共鸣（同元素 2 只）
  {
    id: 'fire_resonance',
    name: '炎之共鸣',
    desc: '队伍中有 2 只火属性宠物，全队攻击力 +8%',
    check: pets => pets.filter(p => p.element === 'fire').length >= 2,
    bonus: { atk_pct: 0.08 },
  },
  {
    id: 'water_resonance',
    name: '水之共鸣',
    desc: '队伍中有 2 只水属性宠物，全队HP +10%',
    check: pets => pets.filter(p => p.element === 'water').length >= 2,
    bonus: { hp_pct: 0.10 },
  },
  {
    id: 'wind_resonance',
    name: '风之共鸣',
    desc: '队伍中有 2 只风属性宠物，全队速度 +8',
    check: pets => pets.filter(p => p.element === 'wind').length >= 2,
    bonus: { spd: 8 },
  },
  {
    id: 'thunder_resonance',
    name: '雷之共鸣',
    desc: '队伍中有 2 只雷属性宠物，全队暴击率 +5%',
    check: pets => pets.filter(p => p.element === 'thunder').length >= 2,
    bonus: { crit_rate: 0.05 },
  },
  {
    id: 'light_resonance',
    name: '光之共鸣',
    desc: '队伍中有 2 只光属性宠物，全队效果命中 +10%',
    check: pets => pets.filter(p => p.element === 'light').length >= 2,
    bonus: { effect_hit: 0.10 },
  },
  {
    id: 'dark_resonance',
    name: '暗之共鸣',
    desc: '队伍中有 2 只暗属性宠物，全队暴击伤害 +15%',
    check: pets => pets.filter(p => p.element === 'dark').length >= 2,
    bonus: { crit_dmg: 0.15 },
  },
  // 系列羁绊
  {
    id: 'zodiac_trio',
    name: '生肖三合',
    desc: '队伍中有 3 只生肖系列宠物，全队经验获取 +15%',
    check: pets => pets.filter(p => isZodiac(p)).length >= 3,
    bonus: { exp_bonus: 0.15 },
  },
  {
    id: 'zodiac_full',
    name: '十二生肖大全',
    desc: '集齐全部 12 只生肖宠物，全队全属性 +20%',
    check: pets => countUniqueZodiac(pets) >= 12,
    bonus: { all_pct: 0.20 },
  },
  {
    id: 'cute_trio',
    name: '萌宠三人组',
    desc: '队伍中有 3 只萌宠系列宠物，全队金币获取 +20%',
    check: pets => pets.filter(p => isCute(p)).length >= 3,
    bonus: { gold_bonus: 0.20 },
  },
  {
    id: 'cute_full',
    name: '萌宠大家庭',
    desc: '集齐全部 16 只萌宠，全队全属性 +15%',
    check: pets => countUniqueCute(pets) >= 16,
    bonus: { all_pct: 0.15 },
  },
  // 稀有度羁绊
  {
    id: 'legendary_duo',
    name: '传说双星',
    desc: '队伍中有 2 只传说以上宠物，全队攻击力 +12%',
    check: pets => pets.filter(p => isLegendaryPlus(p)).length >= 2,
    bonus: { atk_pct: 0.12 },
  },
  {
    id: 'mythic_presence',
    name: '高阶稀有',
    desc: '队伍中有 1 只神话或限定角色，全队全属性 +10%',
    check: pets => pets.some(p => p.rarity === 'mythic'),
    bonus: { all_pct: 0.10 },
  },
  {
    id: 'element_rainbow',
    name: '元素幻彩',
    desc: '编队至少 4 种不同元素，全队防御 +10%',
    check: pets => {
      if (pets.length < 4) return false;
      return new Set(pets.map(p => p.element).filter(Boolean)).size >= 4;
    },
    bonus: { def_pct: 0.10 },
  },
  {
    id: 'series_mixed',
    name: '双系协力',
    desc: '编队中同时含生肖与萌宠系列，全队速度 +6、暴击率 +3%',
    check: pets => pets.filter(p => PET_TEMPLATES[p.speciesId]?.series === 'zodiac').length >= 1
      && pets.filter(p => PET_TEMPLATES[p.speciesId]?.series === 'cute').length >= 1,
    bonus: { spd: 6, crit_rate: 0.03 },
  },
  {
    id: 'mono_element_line',
    name: '纯系爆发',
    desc: '编队 3 只及以上且同元素，全队攻击 +15%',
    check: pets => pets.length >= 3 && new Set(pets.map(p => p.element)).size === 1,
    bonus: { atk_pct: 0.15 },
  },
  {
    id: 'path_break_super_line',
    name: '击破·超击破线',
    desc: '虚无与存护同时在场，全队攻击 +4%、防御 +4%（合并旧「击破轴+超击破壳」，避免同条件双羁绊叠乘）',
    check: pets => pets.some(p => battlePathOf(p) === PATH_IDS.nihility)
      && pets.some(p => battlePathOf(p) === PATH_IDS.preservation),
    bonus: { atk_pct: 0.04, def_pct: 0.04 },
  },
  {
    id: 'path_dual_carry',
    name: '双 C 协力',
    desc: '毁灭/巡猎/智识至少占 2 席，全队暴击率 +4%',
    check: pets => pets.filter(p => {
      const b = battlePathOf(p);
      return b === PATH_IDS.destruction || b === PATH_IDS.hunt || b === PATH_IDS.erudition;
    }).length >= 2,
    bonus: { crit_rate: 0.04 },
  },
  {
    id: 'path_control_web',
    name: '控制网',
    desc: '虚无与记忆同时在场，效果命中 +8%',
    check: pets => pets.some(p => battlePathOf(p) === PATH_IDS.nihility)
      && pets.some(p => battlePathOf(p) === PATH_IDS.remembrance),
    bonus: { effect_hit: 0.08 },
  },
  {
    id: 'path_memory_summon',
    name: '忆灵共鸣',
    desc: '记忆与同谐同时在场，全队速度 +5',
    check: pets => pets.some(p => battlePathOf(p) === PATH_IDS.remembrance)
      && pets.some(p => battlePathOf(p) === PATH_IDS.harmony),
    bonus: { spd: 5 },
  },
];

// ── 计算激活的羁绊 ────────────────────────────────────────────────────────────

/**
 * 计算当前存档中所有宠物激活的羁绊
 * @param {PetData[]} pets
 * @returns {{ activeBonds: BondRule[], totalBonus: object }}
 */
export function calcBonds(pets) {
  if (!Array.isArray(pets) || pets.length === 0) {
    return { activeBonds: [], totalBonus: {} };
  }

  const activeBonds = BOND_RULES.filter(rule => rule.check(pets));
  const totalBonus = {};

  for (const bond of activeBonds) {
    for (const [key, val] of Object.entries(bond.bonus)) {
      totalBonus[key] = (totalBonus[key] || 0) + val;
    }
  }

  return { activeBonds, totalBonus };
}

/**
 * 将羁绊加成应用到战斗属性上
 * @param {object} baseStats - calcAllStats 返回的属性
 * @param {object} bondBonus - calcBonds 返回的 totalBonus
 */
export function applyBondBonus(baseStats, bondBonus) {
  if (!bondBonus || Object.keys(bondBonus).length === 0) return baseStats;

  const allPct = bondBonus.all_pct || 0;
  const atkPct = (bondBonus.atk_pct || 0) + allPct;
  const hpPct  = (bondBonus.hp_pct  || 0) + allPct;
  const defPct = (bondBonus.def_pct  || 0) + allPct;

  return {
    ...baseStats,
    hp:      Math.floor(baseStats.hp  * (1 + hpPct)),
    atk:     Math.floor(baseStats.atk * (1 + atkPct)),
    def:     Math.floor(baseStats.def * (1 + defPct)),
    spd:     baseStats.spd + (bondBonus.spd || 0),
    crit:    Math.min(100, baseStats.crit + ((bondBonus.crit_rate || 0) * 100)),
    critDmg: baseStats.critDmg + ((bondBonus.crit_dmg || 0) * 100),
  };
}

/**
 * 获取所有羁绊规则（用于 UI 展示）
 */
export function getAllBondRules() {
  return BOND_RULES;
}

// ── 工具函数 ──────────────────────────────────────────────────────────────────

function isZodiac(pet) {
  const tpl = PET_TEMPLATES[pet.speciesId];
  return tpl?.series === 'zodiac';
}

function isCute(pet) {
  const tpl = PET_TEMPLATES[pet.speciesId];
  return tpl?.series === 'cute';
}

function isLegendaryPlus(pet) {
  return pet.rarity === 'legendary' || pet.rarity === 'mythic';
}

function countUniqueZodiac(pets) {
  const ids = new Set(pets.filter(isZodiac).map(p => p.speciesId));
  return ids.size;
}

function countUniqueCute(pets) {
  const ids = new Set(pets.filter(isCute).map(p => p.speciesId));
  return ids.size;
}
