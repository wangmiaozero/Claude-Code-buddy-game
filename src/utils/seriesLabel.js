/**
 * 统一的系列标签工具：宠物 vs 角色分类展示
 */

import { getPathForSpecies, getPathLabel } from '../config/paths.config.js';
import { t } from '../i18n/index.js';

/**
 * 根据模板返回系列展示标签
 * @param {object|null} template - PET_TEMPLATES 中的模板对象
 * @returns {string}
 */
export function getSeriesLabel(template) {
  if (!template) return t('series.companion');
  return t(`series.${template.series}`) || t('series.companion');
}

/**
 * 判断模板是否为角色（非宠物）
 */
export function isCharacterTemplate(template) {
  return template?.series === 'warp_lane';
}

/**
 * 返回角色/宠物的副标签（角色→命途，宠物→性格名）
 * @param {object} pet - 宠物/角色数据
 * @param {object|null} template - PET_TEMPLATES 中的模板对象
 * @returns {string}
 */
export function getUnitSubLabel(pet, template) {
  if (isCharacterTemplate(template)) {
    const pathId = pet.battlePath || template?.battlePath || getPathForSpecies(pet.speciesId);
    return getPathLabel(pathId);
  }
  return t(`personality.${pet.personality}`) || pet.personality || '';
}
