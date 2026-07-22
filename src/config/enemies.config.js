/**
 * 野怪模板配置 - 汇总所有野怪并提供查询函数
 * tier: 'normal' | 'elite' | 'rare_encounter'
 */

import { TIER1_ENEMIES } from './enemies/tier1.js';
import { TIER2_ENEMIES } from './enemies/tier2.js';
import { DIVINE_ENEMIES } from './enemies/divine.js';
import { WARP_HSR_ENEMIES } from './enemies/warpHsr.js';
import { inferEnemyPath } from './paths.config.js';
import { migrateElement } from '../core/elementRegistry.js';

export const ENEMY_TEMPLATES = [...TIER1_ENEMIES, ...TIER2_ENEMIES, ...DIVINE_ENEMIES, ...WARP_HSR_ENEMIES];

/**
 * 动态生成超出模板范围的野怪（用于高等级玩家）
 */
function generateScaledEnemy(level, tier = 'normal') {
  const ELEMENTS = ['fire', 'water', 'wind', 'thunder', 'light', 'dark'];
  const NAMES = {
    normal: ['混沌元素体', '星界游荡者', '次元裂缝守卫', '永恒战士', '虚空行者', '命运编织者', '时空破坏者', '无尽深渊使者'],
    elite: ['星界霸主', '次元裂缝领主', '永恒守卫将军', '虚空征服者', '命运裁决者', '时空毁灭者', '深渊统治者', '混沌领主'],
  };
  const SKILL_POOLS = [
    ['basic_attack', 'battle_cry', 'power_strike'],
    ['basic_attack', 'dark_pulse', 'shadow_annihilation'],
    ['basic_attack', 'inferno', 'dragon_breath'],
    ['basic_attack', 'tidal_wave', 'water_blast'],
    ['basic_attack', 'divine_judgment', 'light_beam'],
    ['basic_attack', 'mythic_burst', 'weaken'],
  ];

  const namePool = NAMES[tier] || NAMES.normal;
  const idx = level % namePool.length;
  const elemIdx = level % ELEMENTS.length;
  const scale = tier === 'elite'
    ? 1 + (level / 100) * 1.2
    : 1 + (level / 100) * 0.8;

  const rawEl = ELEMENTS[elemIdx];
  const scaled = {
    id: `scaled_${tier}_${level}`,
    name: namePool[idx],
    element: migrateElement(rawEl),
    tier,
    levelRange: [level - 10, level + 10],
    baseStats: {
      hp: Math.floor(600 * scale),
      atk: Math.floor(500 * scale),
      def: Math.floor(350 * scale),
      spd: Math.floor(180 * scale),
      crit: Math.min(50, 30 + Math.floor(level / 100)),
      critDmg: Math.min(350, 220 + Math.floor(level / 50)),
    },
    skills: SKILL_POOLS[elemIdx],
    expReward: [Math.floor(1500 * scale), Math.floor(2500 * scale)],
    goldReward: [Math.floor(500 * scale), Math.floor(900 * scale)],
    ...(tier === 'elite'
      ? { dropTable: { evolutionStones: [2, 4], mythicFragments: [1, 2], bossTokens: [0, 1] } }
      : {}),
    description: `等级 ${level} 的${tier === 'elite' ? '精英' : ''}野怪，随着你的成长而变得更强`,
    _dynamic: true,
    maxToughness: Math.max(24, 20 + Math.floor(level * 2.2)),
  };
  scaled.battlePath = inferEnemyPath(scaled);
  return scaled;
}

/** 根据宠物等级获取普通野怪列表 */
export function getEnemiesForLevel(level, isTraining = false) {
  if (isTraining) {
    return ENEMY_TEMPLATES.filter(e => e.isTraining);
  }

  const candidates = ENEMY_TEMPLATES.filter(e => {
    if (e.isTraining || e.tier !== 'normal') return false;
    const [min, max] = e.levelRange;
    return level >= min - 5 && level <= max + 20;
  });

  if (candidates.length === 0) {
    return [generateScaledEnemy(level, 'normal')];
  }
  return candidates;
}

/** 根据宠物等级获取精英野怪列表 */
export function getEliteEnemiesForLevel(level) {
  const candidates = ENEMY_TEMPLATES.filter(e => {
    if (e.isTraining || e.tier !== 'elite') return false;
    const [min, max] = e.levelRange;
    return level >= min - 5 && level <= max + 20;
  });

  if (candidates.length === 0) {
    return [generateScaledEnemy(level, 'elite')];
  }
  return candidates;
}

/** 根据宠物等级获取稀有遭遇怪（概率触发） */
export function getRareEncounterForLevel(level) {
  const candidates = ENEMY_TEMPLATES.filter(e => {
    if (e.tier !== 'rare_encounter') return false;
    const [min, max] = e.levelRange;
    return level >= min - 5 && level <= max + 20;
  });
  return candidates.length > 0 ? candidates : null;
}
