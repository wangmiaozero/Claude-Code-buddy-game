/**
 * 宠物种族模板配置 - 汇总十二生肖系列和可爱萌宠系列
 */

import { ZODIAC_PET_TEMPLATES } from './pets/zodiac.js';
import { CUTE_PET_TEMPLATES } from './pets/cute.js';
import { DIVINE_PET_TEMPLATES } from './pets/divine.js';
import { WARP_LANE_PET_TEMPLATES } from './warp/laneTemplates.js';
import { WARP_LANE_V2_PET_TEMPLATES } from './warp/laneTemplatesV2.js';

export const PET_TEMPLATES = {
  ...ZODIAC_PET_TEMPLATES,
  ...CUTE_PET_TEMPLATES,
  ...DIVINE_PET_TEMPLATES,
  ...WARP_LANE_PET_TEMPLATES,
  ...WARP_LANE_V2_PET_TEMPLATES,
};

/** 获取所有宠物模板列表 */
export function getAllPetTemplates() {
  return Object.values(PET_TEMPLATES);
}

/** 按系列获取宠物模板 */
export function getPetTemplatesBySeries(series) {
  return Object.values(PET_TEMPLATES).filter(p => p.series === series);
}
