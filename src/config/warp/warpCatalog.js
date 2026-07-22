/**
 * 跃迁卡池目录：类型、保底参数、UP 与兑换
 */

import { PET_TEMPLATES } from '../pets.config.js';
import { LC_TEMPLATES } from '../../logic/Equipment.js';

export const CRYSTALS_PER_TICKET = 160;

export const POOL_TYPES = {
  beginner: 'beginner',
  standard: 'standard',
  limitedChar: 'limited_char',
  limitedLc: 'limited_lc',
};

export const TICKET = {
  pass: 'starRailPass',
  special: 'starRailSpecialPass',
};

export const LIMITED_CHAR_BANNERS = [
  { id: 'jingyuan', speciesId: 'warp_jingyuan', label: '景元', upName: '景元' },
  { id: 'sparkle', speciesId: 'warp_sparkle', label: '花火', upName: '花火' },
  { id: 'robin', speciesId: 'warp_robin', label: '知更鸟', upName: '知更鸟' },
  { id: 'aventurine', speciesId: 'warp_aventurine', label: '砂金', upName: '砂金' },
  // v1.0.60 第二组四五星（战斗数值暂用模板占位，抽卡/入库/图鉴全链路生效）
  { id: 'acheron', speciesId: 'warp_acheron', label: '黄泉', upName: '黄泉' },
  { id: 'ruanmei', speciesId: 'warp_ruanmei', label: '阮·梅', upName: '阮·梅' },
  { id: 'fuxuan', speciesId: 'warp_fuxuan', label: '符玄', upName: '符玄' },
  { id: 'jingliu', speciesId: 'warp_jingliu', label: '镜流', upName: '镜流' },
];

/**
 * 预告位：仅用于展示，不参与任何抽卡/保底/结算逻辑
 * 不能进入 warpPullEngine，也不会出现在 warpCharacters / warpPools 中
 */
export const UPCOMING_CHAR_BANNERS = [
  {
    id: 'silver_wolf_lv999',
    label: '银狼 Lv.999',
    upName: '银狼 Lv.999',
    teaser: '敬请期待',
    tagline: '「算力过载·以太协议破译中」',
    element: 'quantum',
    path: 'nihility',
  },
];

export const LIMITED_LC_BANNERS = [
  { id: 'lc_dawn', templateId: 'warp_lc_dawn', label: '拂晓之前', upName: '拂晓之前' },
  { id: 'lc_game', templateId: 'warp_lc_game', label: '游戏尘寰', upName: '游戏尘寰' },
  { id: 'lc_night', templateId: 'warp_lc_night', label: '夜色流光满溢', upName: '夜色流光满溢' },
  { id: 'lc_fate', templateId: 'warp_lc_fate', label: '命运从未公平', upName: '命运从未公平' },
  { id: 'lc_along', templateId: 'warp_lc_along_shore', label: '行于流逝的岸', upName: '行于流逝的岸' },
  { id: 'lc_past', templateId: 'warp_lc_past_self', label: '镜中故我', upName: '镜中故我' },
  { id: 'lc_eyes', templateId: 'warp_lc_eyes_closed', label: '她已闭上双眼', upName: '她已闭上双眼' },
  { id: 'lc_sword', templateId: 'warp_lc_sword_body', label: '此身为剑', upName: '此身为剑' },
];

/** 标准 3★ 光锥池（非 UP） */
export const THREE_STAR_LC_IDS = Object.keys(LC_TEMPLATES).filter(id => LC_TEMPLATES[id].stars === 3);

/** 4★ 光锥 */
export const FOUR_STAR_LC_IDS = Object.keys(LC_TEMPLATES).filter(id => LC_TEMPLATES[id].stars === 4);

/** 5★ 常驻光锥（非限定 UP 时可歪） */
export const FIVE_STAR_STANDARD_LC_IDS = Object.keys(LC_TEMPLATES).filter(
  id => LC_TEMPLATES[id].stars === 5 && !id.startsWith('warp_lc_')
);

const RARITY_TO_STARS = {
  common: 3,
  rare: 4,
  sr: 4,
  epic: 5,
  legendary: 5,
  mythic: 5,
};

/**
 * 已有宠物模板按稀有度映射到跃迁星级（用于进池）
 */
export function getPetTemplateStarTier(template) {
  return RARITY_TO_STARS[template.rarityBias] || 4;
}

/** 可进池的非 warp_lane 宠物 speciesId 列表（按模板分层） */
export function buildPoolablePetSpecies() {
  const list = [];
  for (const t of Object.values(PET_TEMPLATES)) {
    if (t.series === 'warp_lane') continue;
    list.push({
      speciesId: t.id,
      speciesName: t.name,
      tier: getPetTemplateStarTier(t),
    });
  }
  return list;
}

export const POOLABLE_PETS = buildPoolablePetSpecies();

export function pickRandom(rng, arr) {
  if (!arr?.length) return null;
  return arr[Math.floor(rng() * arr.length)];
}
