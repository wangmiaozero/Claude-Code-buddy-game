/**
 * 副本奖励生成：敌人构建 + 各副本掉落滚算
 */

import { RELIC_SETS, LC_TEMPLATES, createRelic, createLightCone, RELIC_SLOTS } from '../logic/Equipment.js';
import { chance, pickRandom, randInt, weightedRandom } from '../utils/random.js';

const DUNGEON_ELEMENTS = ['fire', 'water', 'wind', 'thunder', 'light', 'dark'];
const RELIC_SET_IDS = Object.keys(RELIC_SETS);
const LIGHT_CONE_IDS = Object.keys(LC_TEMPLATES);
const HIGH_VALUE_RELIC_SETS = ['elem_set', 'control_set', 'divine_set'];
const HIGH_VALUE_LIGHT_CONES = ['divine_power', 'control_master', 'undying_will'];

export function buildDungeonEnemy(dungeon, playerLevel, tierCfg) {
  const m = tierCfg.enemyMult;
  const enemyLevel = playerLevel + (dungeon.isBoss ? 5 : 2);
  const element = DUNGEON_ELEMENTS[playerLevel % DUNGEON_ELEMENTS.length];
  return {
    id: `${dungeon.id}_${enemyLevel}`,
    name: dungeon.enemyName,
    element,
    tier: dungeon.isBoss ? 'elite' : 'normal',
    isBoss: dungeon.isBoss,
    level: enemyLevel,
    levelRange: [enemyLevel, enemyLevel],
    rarity: dungeon.isBoss ? 'epic' : 'rare',
    baseStats: {
      hp:      Math.floor((180 + playerLevel * (dungeon.isBoss ? 0.55 : 0.38)) * m),
      atk:     Math.floor((45  + playerLevel * (dungeon.isBoss ? 0.22 : 0.16)) * m),
      def:     Math.floor((28  + playerLevel * (dungeon.isBoss ? 0.18 : 0.12)) * m),
      spd:     Math.floor((22  + playerLevel * (dungeon.isBoss ? 0.06 : 0.045)) * m),
      crit:    Math.min(35, 8 + Math.floor(playerLevel * 0.02)),
      critDmg: 135 + Math.floor(playerLevel * 0.08),
      elementAffinity: 10 + Math.floor(playerLevel * 0.03),
      growth: 1,
    },
    skills: dungeon.enemySkills,
    expReward: [Math.floor(180 + playerLevel * 10), Math.floor(260 + playerLevel * 13)],
    goldReward: [Math.floor(70 + playerLevel * 5), Math.floor(110 + playerLevel * 7)],
    dropTable: {},
  };
}

export function rollDungeonRewards(dungeonId, enemyLevel, tier) {
  switch (dungeonId) {
    case 'relic_realm':     return rollRelicRealmRewards(enemyLevel, tier);
    case 'lightcone_tower': return rollLightConeTowerRewards(tier);
    case 'gold_ruins':      return rollGoldRuinsRewards(enemyLevel, tier);
    case 'exp_ruins':       return rollExpRuinsRewards(enemyLevel, tier);
    case 'skill_ruins':     return rollSkillRuinsRewards(tier);
    case 'material_ruins':  return rollMaterialRuinsRewards(tier);
    default:                return createEmptyDungeonRewards();
  }
}

export function createEmptyDungeonRewards() {
  return { resources: {}, relics: [], lightCones: [] };
}

export function mergeInventoryRewards(inventory, rewards) {
  return {
    relics: [...(inventory?.relics || []), ...(rewards.relics || [])],
    lightCones: [...(inventory?.lightCones || []), ...(rewards.lightCones || [])],
  };
}

function rollRelicStarsByTier(tier) {
  if (tier >= 9) return weightedRandom([5, 4, 3], [80, 18, 2]);
  if (tier >= 7) return weightedRandom([5, 4, 3], [60, 32, 8]);
  if (tier >= 5) return weightedRandom([5, 4, 3], [35, 45, 20]);
  if (tier >= 3) return weightedRandom([5, 4, 3], [15, 50, 35]);
  return weightedRandom([5, 4, 3], [5, 30, 65]);
}

function rollRelicRealmRewards(enemyLevel, tier) {
  const pool = tier >= 6 ? [...HIGH_VALUE_RELIC_SETS, ...RELIC_SET_IDS] : RELIC_SET_IDS;
  const relics = [createRelic(pickRandom(RELIC_SLOTS), pickRandom(pool), rollRelicStarsByTier(tier))];
  const extraChance = tier >= 10 ? 0.6 : tier >= 7 ? 0.4 : tier >= 5 ? 0.25 : 0.1;
  if (chance(extraChance)) {
    relics.push(createRelic(pickRandom(RELIC_SLOTS), pickRandom(pool), rollRelicStarsByTier(tier)));
  }
  return { resources: { evolutionStones: tier >= 5 ? randInt(1, 2) : 1 }, relics, lightCones: [] };
}

function rollLightConeTowerRewards(tier) {
  const coreBase = tier >= 8 ? randInt(6, 10) : tier >= 5 ? randInt(4, 7) : randInt(2, 5);
  const lcChance = tier >= 9 ? 0.7 : tier >= 7 ? 0.5 : tier >= 5 ? 0.35 : tier >= 3 ? 0.2 : 0.1;
  const pool = tier >= 6 ? [...HIGH_VALUE_LIGHT_CONES, ...LIGHT_CONE_IDS] : LIGHT_CONE_IDS;
  return {
    resources: { lightConeCores: coreBase, crystals: chance(tier >= 6 ? 0.4 : 0.15) ? (tier >= 8 ? 2 : 1) : 0 },
    relics: [],
    lightCones: chance(lcChance) ? [createLightCone(pickRandom(pool))] : [],
  };
}

function rollGoldRuinsRewards(enemyLevel, tier) {
  const base = 200 + enemyLevel * 8;
  return { resources: { gold: Math.floor(base * (1 + (tier - 1) * 0.3) * (0.9 + Math.random() * 0.2)) }, relics: [], lightCones: [] };
}

function rollExpRuinsRewards(enemyLevel, tier) {
  return {
    resources: {
      trainingTickets: tier >= 7 ? randInt(3, 5) : tier >= 4 ? randInt(2, 3) : 1,
      food: tier >= 5 ? randInt(3, 6) : randInt(1, 3),
    },
    relics: [],
    lightCones: [],
    expMultiplier: 1 + tier * 0.15,
  };
}

function rollSkillRuinsRewards(tier) {
  return {
    resources: {
      skillBooks: tier >= 8 ? randInt(3, 5) : tier >= 5 ? randInt(2, 3) : 1,
      gold: tier >= 5 ? randInt(100, 200) : randInt(50, 100),
    },
    relics: [],
    lightCones: [],
  };
}

function rollMaterialRuinsRewards(tier) {
  return {
    resources: {
      evolutionStones: tier >= 6 ? randInt(3, 5) : randInt(2, 4),
      breakthroughMats: tier >= 5 ? randInt(1, 2) : (chance(0.4) ? 1 : 0),
      potions: chance(0.3) ? 1 : 0,
      crystals: chance(tier >= 7 ? 0.25 : 0.08) ? 1 : 0,
    },
    relics: [],
    lightCones: [],
  };
}
