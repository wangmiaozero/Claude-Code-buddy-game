/**
 * 周期挑战：事件副本池定义 + 奖励标准化
 */

import { createLightCone, createRelic } from '../logic/Equipment.js';

export const EVENT_DUNGEON_POOL = [
  {
    id: 'crystal_carnival', name: '晶辉嘉年华', icon: '🎆', element: 'light', enemyName: '晶辉庆典守卫',
    description: '晶辉嘉年华开启，本周重点产出星琼与金币。',
    rewards: (tier) => ({
      resources: { gold: 350 + tier * 180, crystals: tier >= 4 ? 2 + Math.floor(tier / 2) : 1, relicDust: 8 + tier * 5 },
      relics: tier >= 4 ? [createRelic('orb', 'gold_set', 4 + Math.floor(tier / 5))] : [],
      lightCones: [],
    }),
    skills: ['basic_attack', 'light_beam', 'divine_judgment', 'iron_defense'],
  },
  {
    id: 'shadow_supply', name: '暗蚀补给线', icon: '🕳️', element: 'dark', enemyName: '暗蚀补给统领',
    description: '暗蚀补给线失控，本周重点产出技能书与光锥核心。',
    rewards: (tier) => ({
      resources: { skillBooks: 1 + Math.floor(tier / 2), lightConeCores: 4 + tier * 2, gold: 200 + tier * 120 },
      relics: tier >= 3 ? [createRelic('body', 'control_set', tier >= 5 ? 5 : 4)] : [],
      lightCones: tier >= 5 ? [createLightCone('control_master')] : [],
    }),
    skills: ['basic_attack', 'dark_pulse', 'weaken', 'shadow_annihilation'],
  },
  {
    id: 'storm_forge', name: '风雷锻场', icon: '🌩️', element: 'thunder', enemyName: '风雷锻场监工',
    description: '风雷锻场异动，本周重点产出遗器尘埃与突破材料。',
    rewards: (tier) => ({
      resources: { relicDust: 15 + tier * 8, breakthroughMats: tier >= 3 ? 1 : 0, evolutionStones: 1 + Math.floor(tier / 2), gold: 220 + tier * 100 },
      relics: tier >= 4 ? [createRelic('feet', 'spd_set', tier >= 5 ? 5 : 4)] : [],
      lightCones: [],
    }),
    skills: ['basic_attack', 'thunder_bolt', 'quick_step', 'power_strike'],
  },
  {
    id: 'divine_realm_rift', name: '神兽领域裂隙', icon: '🐉', element: 'fire', enemyName: '神兽裂隙统御者',
    description: '神兽领域出现裂隙，神兽系野怪涌出，本周重点产出进化材料与神话碎片。',
    rewards: (tier) => ({
      resources: { evolutionStones: 2 + tier, mythicFragments: tier >= 3 ? 1 + Math.floor(tier / 3) : 0, crystals: tier >= 4 ? 1 + Math.floor(tier / 3) : 0, divineSigils: 2 + tier, gold: 300 + tier * 150 },
      relics: [createRelic('rope', 'divine_set', tier >= 4 ? 5 : 4)],
      lightCones: tier >= 4 ? [createLightCone('divine_power')] : [],
    }),
    skills: ['basic_attack', 'dragon_breath', 'fire_strike', 'inferno'],
    isDivine: true,
  },
  {
    id: 'tidal_surge', name: '潮汐涌动', icon: '🌊', element: 'water', enemyName: '潮汐涌动统领',
    description: '潮汐异常涌动，本周重点产出突破材料与觉醒核心。',
    rewards: (tier) => ({
      resources: { breakthroughMats: 1 + Math.floor(tier / 2), awakeningCores: tier >= 4 ? 1 : 0, potions: 1 + Math.floor(tier / 3), gold: 250 + tier * 130 },
      relics: tier >= 3 ? [createRelic('body', 'divine_set', tier >= 5 ? 5 : 4)] : [],
      lightCones: tier >= 5 ? [createLightCone('undying_will')] : [],
    }),
    skills: ['basic_attack', 'tidal_wave', 'water_blast', 'iron_defense'],
  },
  {
    id: 'wind_trial', name: '疾风试炼', icon: '🌪️', element: 'wind', enemyName: '疾风试炼教官',
    description: '疾风试炼开启，速度与连击的极限考验，本周重点产出训练券与技能书。',
    rewards: (tier) => ({
      resources: { trainingTickets: 2 + tier, skillBooks: Math.floor(tier / 2), food: 3 + tier * 2, gold: 180 + tier * 110 },
      relics: tier >= 3 ? [createRelic('feet', 'control_set', tier >= 5 ? 5 : 4)] : [],
      lightCones: tier >= 5 ? [createLightCone('control_master')] : [],
    }),
    skills: ['basic_attack', 'wind_slash', 'quick_step', 'double_strike'],
  },
];

export function normalizeEventRewards(bundle = {}) {
  if (bundle.resources || bundle.relics || bundle.lightCones) {
    return { resources: { ...(bundle.resources || {}) }, relics: [...(bundle.relics || [])], lightCones: [...(bundle.lightCones || [])] };
  }
  return { resources: { ...bundle }, relics: [], lightCones: [] };
}

export function mergeInventoryRewards(inventory, rewards) {
  return {
    relics: [...(inventory?.relics || []), ...(rewards.relics || [])],
    lightCones: [...(inventory?.lightCones || []), ...(rewards.lightCones || [])],
  };
}
