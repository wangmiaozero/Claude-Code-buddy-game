/**
 * 光锥核心铸造 / 兑换服务
 */

import { LC_TEMPLATES, createLightCone } from '../logic/Equipment.js';
import { ResourceService } from './ResourceService.js';
import { pickRandom, weightedRandom } from '../utils/random.js';

export const LIGHT_CONE_EXCHANGE_COSTS = {
  3: 18,
  4: 45,
  5: 90,
};

export const LIGHT_CONE_RANDOM_FORGE_COST = 30;

export function listExchangeableLightCones() {
  return Object.values(LC_TEMPLATES)
    .sort((a, b) => {
      if (b.stars !== a.stars) return b.stars - a.stars;
      return a.name.localeCompare(b.name, 'zh-Hans-CN');
    });
}

export function getExchangeCost(templateId) {
  const template = LC_TEMPLATES[templateId];
  if (!template) return null;
  return LIGHT_CONE_EXCHANGE_COSTS[template.stars] ?? 45;
}

export function exchangeLightCone(templateId, resources) {
  const template = LC_TEMPLATES[templateId];
  if (!template) {
    return { success: false, message: '未知光锥模板' };
  }

  const cost = getExchangeCost(templateId);
  if (!ResourceService.hasEnough(resources, { lightConeCores: cost })) {
    return { success: false, message: `光锥核心不足，需要 ${cost} 个` };
  }

  return {
    success: true,
    cost,
    lightCone: createLightCone(templateId),
    newResources: ResourceService.deduct(resources, { lightConeCores: cost }),
    message: `兑换成功！获得光锥「${template.name}」`,
  };
}

export function forgeRandomLightCone(resources) {
  if (!ResourceService.hasEnough(resources, { lightConeCores: LIGHT_CONE_RANDOM_FORGE_COST })) {
    return { success: false, message: `光锥核心不足，需要 ${LIGHT_CONE_RANDOM_FORGE_COST} 个` };
  }

  const stars = weightedRandom([5, 4, 3], [10, 40, 50]);
  const candidates = Object.values(LC_TEMPLATES).filter(template => template.stars === stars);
  const selected = pickRandom(candidates);

  return {
    success: true,
    cost: LIGHT_CONE_RANDOM_FORGE_COST,
    lightCone: createLightCone(selected.id),
    newResources: ResourceService.deduct(resources, { lightConeCores: LIGHT_CONE_RANDOM_FORGE_COST }),
    message: `铸造成功！获得光锥「${selected.name}」`,
  };
}
