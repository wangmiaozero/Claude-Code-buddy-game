/**
 * 平衡锚点：以《崩坏：星穹铁道》Lv.80 E0 典型面板为基准，供数值对比与后续重平衡使用。
 *
 * 当前项目的稀有度-等级曲线：
 *   final = base * (1 + 0.015 * (level - 1) * rarityMult)
 *   Lv.80 × mythic(4.0) → base * 5.74
 *
 * 设计策略：
 *   - 神话角色（warp_lane 系列）baseStats 按 target / 5.74 反推，已达标
 *   - 非 warp 系宠物（cute / zodiac / divine）：baseStats 以 common 起步设计，
 *     升阶到 mythic 后总面板会低于 warp 50% 左右；后续若要追平，可在 stats.js
 *     引入 `applyRarityBaseBoost()` 做阶梯补偿
 *   - 敌方 baseStats 不走稀有度倍率，单独用等级缩放
 */

import { PATH_IDS } from './paths.config.js';

/** HSR Lv.80 E0 各命途期望面板（参考值，允许 ±15% 容差） */
export const HSR_LV80_TARGETS = {
  [PATH_IDS.destruction]:  { hp: 1250, atk: 720, def: 420, spd: 100 },
  [PATH_IDS.hunt]:         { hp: 1100, atk: 760, def: 400, spd: 107 },
  [PATH_IDS.erudition]:    { hp: 1150, atk: 700, def: 420, spd: 102 },
  [PATH_IDS.harmony]:      { hp: 1150, atk: 620, def: 430, spd: 100 },
  [PATH_IDS.nihility]:     { hp: 1150, atk: 660, def: 430, spd: 100 },
  [PATH_IDS.preservation]: { hp: 1300, atk: 620, def: 530, spd:  95 },
  [PATH_IDS.abundance]:    { hp: 1250, atk: 620, def: 430, spd:  95 },
  [PATH_IDS.remembrance]:  { hp: 1180, atk: 680, def: 420, spd: 101 },
};

/** 当前曲线下，Lv.80 × 指定稀有度的基础值乘数 */
export const RARITY_LV80_FACTOR = {
  common:    1 + 0.015 * 79 * 1.0,
  rare:      1 + 0.015 * 79 * 1.3,
  sr:        1 + 0.015 * 79 * 1.6,
  epic:      1 + 0.015 * 79 * 2.0,
  legendary: 1 + 0.015 * 79 * 2.8,
  mythic:    1 + 0.015 * 79 * 4.0,
};

/**
 * 根据命途 + 稀有度，回推期望的 baseStats。
 * 可用于数值校准脚本与平衡面板展示。
 */
export function getExpectedBaseStats(pathId, rarity = 'mythic') {
  const tgt = HSR_LV80_TARGETS[pathId] || HSR_LV80_TARGETS[PATH_IDS.destruction];
  const f = RARITY_LV80_FACTOR[rarity] || RARITY_LV80_FACTOR.mythic;
  return {
    hp:  Math.round(tgt.hp  / f),
    atk: Math.round(tgt.atk / f),
    def: Math.round(tgt.def / f),
    spd: Math.round(tgt.spd / f),
  };
}

/**
 * 计算当前面板相对 HSR 锚点的偏差率。
 * 返回 { hp, atk, def, spd } 每项 ratio：
 *   1.0 = 完全匹配，>1 偏高，<1 偏低，超过 ±0.15 视为失衡
 */
export function calcPanelRatio(stats, pathId) {
  const tgt = HSR_LV80_TARGETS[pathId] || HSR_LV80_TARGETS[PATH_IDS.destruction];
  return {
    hp:  stats.hp  ? stats.hp  / tgt.hp  : 0,
    atk: stats.atk ? stats.atk / tgt.atk : 0,
    def: stats.def ? stats.def / tgt.def : 0,
    spd: stats.spd ? stats.spd / tgt.spd : 0,
  };
}

/** HSR 行动回能表：用于能量规则说明与校验 */
export const HSR_ENERGY_RULE = {
  normal: 20,
  active: 30,
  ultimate: 5,
  hitTaken: 10,
  ultimateKill: 10,
};

/** HSR 神君段数：上限、初始 trace 加成、战技/终结加成 */
export const HSR_JING_LORD = {
  maxSegments: 10,
  initialSegments: 3,
  skillGain: 2,
  ultimateGain: 3,
};
