import {
  createLightCone,
  createRelic,
  getLCPassiveDesc,
  LC_TEMPLATES,
  RELIC_SETS,
  RELIC_SLOTS,
  SLOT_NAMES,
  STAT_NAMES,
  getRelicSetName,
} from '../logic/Equipment.js';
import { getAllPetTemplates } from '../config/pets.config.js';
import { RARITY_RATES, PERSONALITIES, RARITY_NAMES } from '../config/game.config.js';
import { ELEMENT_NAMES } from '../config/elements.config.js';
import { weightedRandom, pickRandom } from '../utils/random.js';
import { createPet } from '../models/SaveData.js';
import { TEAM_SIZE } from './TeamService.js';

function pushRelicBundle(relics, relicSetId, relicStars) {
  const stars = relicStars ?? 5;
  for (const slot of RELIC_SLOTS) {
    relics.push(createRelic(slot, relicSetId, stars));
  }
}

export function buildInventoryRewards(mail) {
  const itemRewards = mail?.itemRewards || {};
  const relics = [];
  const lightCones = [];

  if (itemRewards.relicSetId) {
    pushRelicBundle(relics, itemRewards.relicSetId, itemRewards.relicStars);
  }
  if (itemRewards.lightConeTemplateId) {
    lightCones.push(createLightCone(itemRewards.lightConeTemplateId, itemRewards.lightConeSuperimposition || 1));
  }

  if (Array.isArray(itemRewards.relicBundles)) {
    for (const b of itemRewards.relicBundles) {
      if (b?.relicSetId) pushRelicBundle(relics, b.relicSetId, b.relicStars);
    }
  }
  if (Array.isArray(itemRewards.lightConeGrants)) {
    for (const g of itemRewards.lightConeGrants) {
      if (g?.templateId) {
        lightCones.push(createLightCone(g.templateId, g.superimposition ?? 1));
      }
    }
  }

  return { relics, lightCones };
}

function generateRandomPet(existingSpeciesIds = []) {
  const allTemplates = getAllPetTemplates();
  const candidates = allTemplates.filter(t => !existingSpeciesIds.includes(t.id));
  const template = pickRandom(candidates.length > 0 ? candidates : allTemplates);
  const rarities = Object.keys(RARITY_RATES);
  const weights = rarities.map(r => RARITY_RATES[r]);
  return createPet(template, template.name, weightedRandom(rarities, weights), pickRandom(PERSONALITIES));
}

export function buildPetRewards(mail, saveData) {
  if (!mail?.petRewards?.fillTeam) return [];
  const currentCount = saveData.pets?.length || 0;
  const needed = Math.max(0, TEAM_SIZE - currentCount);
  if (needed === 0) return [];

  const existingSpeciesIds = (saveData.pets || []).map(p => p.speciesId);
  const newPets = [];
  for (let i = 0; i < needed; i++) {
    newPets.push(generateRandomPet([...existingSpeciesIds, ...newPets.map(p => p.speciesId)]));
  }
  return newPets;
}

export function mergeInventory(inventory, rewards = {}) {
  return {
    relics: [...(inventory?.relics || []), ...(rewards.relics || [])],
    lightCones: [...(inventory?.lightCones || []), ...(rewards.lightCones || [])],
  };
}

export function buildRewardPreview(mail, saveData) {
  const preview = Object.entries(mail.rewards || {})
    .filter(([, value]) => value)
    .map(([key, amount]) => ({ type: 'resource', key, amount }));

  const itemRewards = mail.itemRewards || {};
  if (itemRewards.relicSetId) {
    preview.push({ type: 'relic_set', setId: itemRewards.relicSetId, stars: itemRewards.relicStars || 5, count: RELIC_SLOTS.length });
  }
  if (itemRewards.lightConeTemplateId) {
    const tpl = LC_TEMPLATES[itemRewards.lightConeTemplateId];
    if (tpl) preview.push({ type: 'light_cone', templateId: tpl.id, name: tpl.name, stars: tpl.stars, superimposition: itemRewards.lightConeSuperimposition || 1 });
  }
  if (Array.isArray(itemRewards.relicBundles)) {
    for (const b of itemRewards.relicBundles) {
      if (b?.relicSetId) {
        preview.push({ type: 'relic_set', setId: b.relicSetId, stars: b.relicStars || 5, count: RELIC_SLOTS.length });
      }
    }
  }
  if (Array.isArray(itemRewards.lightConeGrants)) {
    for (const g of itemRewards.lightConeGrants) {
      const tpl = g?.templateId ? LC_TEMPLATES[g.templateId] : null;
      if (tpl) {
        preview.push({ type: 'light_cone', templateId: tpl.id, name: tpl.name, stars: tpl.stars, superimposition: g.superimposition ?? 1 });
      }
    }
  }
  if (mail.petRewards?.fillTeam) {
    const needed = Math.max(0, TEAM_SIZE - (saveData.pets?.length || 0));
    preview.push(needed > 0 ? { type: 'pets', count: needed } : { type: 'pets_full' });
  }
  return preview;
}

export function formatMailRewardLine(item) {
  if (!item) return '';
  if (item.type === 'resource') return `${item.key}:${item.amount}`;
  if (item.type === 'relic_set') return `${item.stars}星 ${getRelicSetName(item.setId)} 一套（${item.count}件）`;
  if (item.type === 'light_cone') {
    const passive = getLCPassiveDesc({ templateId: item.templateId, superimposition: item.superimposition || 1 });
    return `${item.stars}星 ${item.name}${passive ? ` · ${passive}` : ''}`;
  }
  if (item.type === 'pets') return `随机宠物 ×${item.count}（补齐编队至 4 只）`;
  if (item.type === 'pets_full') return '编队已满，无需补齐';
  if (item.type === 'pet_detail') return `🐾 ${item.name}（${RARITY_NAMES[item.rarity] || item.rarity} · ${ELEMENT_NAMES[item.element] || item.element}）`;
  return '';
}

export function formatMailItemReward(item) {
  if (!item) return '';
  if (item.id && item.slot) {
    return `${item.stars}星 ${getRelicSetName(item.setId)} · ${SLOT_NAMES[item.slot]} · ${STAT_NAMES[item.mainStat?.key] || item.mainStat?.key}`;
  }
  if (item.templateId) {
    const passive = getLCPassiveDesc(item);
    return `${item.stars}星 ${item.name}${passive ? ` · ${passive}` : ''}`;
  }
  if (item.speciesId) {
    return `🐾 ${item.name}（${RARITY_NAMES[item.rarity] || item.rarity} · ${ELEMENT_NAMES[item.element] || item.element}）`;
  }
  return '';
}
