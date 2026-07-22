/**
 * 兑换码服务（v1.0.48 起仅新码；不兼容旧码与旧记录）
 */

import { now } from '../utils/time.js';
import { createRelic, createLightCone } from '../logic/Equipment.js';

function buildStarterEquipmentRewards() {
  return {
    resources: {},
    relics: ['head', 'hand', 'body', 'feet', 'orb', 'rope'].map(slot =>
      createRelic(slot, 'hp_set', 3)
    ),
    lightCones: [
      createLightCone('pet_starter'),
    ],
  };
}

/** 开服兑换码（名称不与历史重复） */
const REDEEM_CODES = {
  '开服星琼补给甲': {
    type: 'once',
    rewards: { resources: { crystals: 480, starRailPass: 3, starRailSpecialPass: 3 } },
    desc: '星琼 ×480 + 星轨通票×3 + 星轨专票×3',
  },
  '开服养成材料乙': {
    type: 'once',
    rewards: { resources: { breakthroughMats: 24, evolutionStones: 20, skillBooks: 18, awakeningCores: 2 } },
    desc: '突破材料、进化石、技能书、觉醒核心',
  },
  '开服光锥遗器材料丙': {
    type: 'once',
    rewards: { resources: { relicDust: 1200, lightConeCores: 24, gold: 40000 } },
    desc: '遗器尘埃、光锥核心与金币（强化/铸造）',
  },
  '开服周常福利丁': {
    type: 'weekly',
    rewards: { resources: { relicDust: 120, skillBooks: 5, breakthroughMats: 3 } },
    desc: '每周可领：遗器尘埃+技能书+突破材料',
  },
};

function currentWeekKey() {
  const d = new Date();
  const jan4 = new Date(d.getFullYear(), 0, 4);
  const dayOfYear = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);
  const weekNum = Math.ceil((dayOfYear + jan4.getDay()) / 7);
  return `${d.getFullYear()}-W${String(weekNum).padStart(2, '0')}`;
}

export function redeemCode(code, redeemedCodes = {}) {
  const config = REDEEM_CODES[code];
  if (!config) {
    return { success: false, message: '兑换码无效' };
  }

  const record = redeemedCodes[code];
  const weekKey = currentWeekKey();

  if (config.type === 'once') {
    if (record) {
      return { success: false, message: '该兑换码已使用过，无法重复兑换' };
    }
  } else if (config.type === 'weekly') {
    if (record && record.lastWeek === weekKey) {
      return { success: false, message: '该兑换码本周已使用，下周可再次兑换' };
    }
  }

  const updatedRecord = {
    ...redeemedCodes,
    [code]: {
      type: config.type,
      lastWeek: weekKey,
      redeemedAt: now(),
    },
  };

  const rewards = config.buildRewards
    ? config.buildRewards()
    : normalizeRewards(config.rewards);

  return {
    success: true,
    message: `兑换成功！获得：${config.desc}`,
    rewards,
    updatedRecord,
  };
}

function normalizeRewards(rewards = {}) {
  if (rewards.resources || rewards.relics || rewards.lightCones) {
    return {
      resources: { ...(rewards.resources || {}) },
      relics: [...(rewards.relics || [])],
      lightCones: [...(rewards.lightCones || [])],
    };
  }

  return {
    resources: { ...rewards },
    relics: [],
    lightCones: [],
  };
}

export { buildStarterEquipmentRewards };
