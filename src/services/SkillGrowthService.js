/**
 * 技能成长服务入口
 * 子模块：skillGrowthData / skillGrowthCalc
 */

import { SKILLS } from '../config/skills.config.js';
import { ResourceService } from './ResourceService.js';
import { t } from '../i18n/index.js';
import {
  SKILL_MAX_LEVEL, SPECIALIZATION_UNLOCK_LEVEL,
  SPECIALIZATIONS, RARITY_COST_MULTIPLIER,
} from './skillGrowthData.js';
import {
  getSkillLevel, getEffectiveSkill, getSpecializationConfig,
  buildSkillGrowthSummary, summarizeSkillGrowth,
} from './skillGrowthCalc.js';

export { SKILL_MAX_LEVEL, SPECIALIZATION_UNLOCK_LEVEL, SPECIALIZATIONS };
export { getSkillLevel, getEffectiveSkill, getSpecializationConfig, buildSkillGrowthSummary, summarizeSkillGrowth };

export function getSpecialization(id = 'balanced') {
  return getSpecializationConfig(id);
}

export function getAllSpecializations() {
  return Object.values(SPECIALIZATIONS);
}

export function canUpgradeSkill(skillId) {
  const skill = SKILLS[skillId];
  if (!skill) return false;
  return skill.type !== 'normal' && skill.type !== 'passive';
}

export function listUpgradeableSkills(pet) {
  const ids = [...new Set([...(pet.skills || []), ...(pet.ultimateSkill ? [pet.ultimateSkill] : [])])];
  return ids.map(id => SKILLS[id]).filter(skill => skill && canUpgradeSkill(skill.id));
}

export function calcSkillUpgradeCost(skillId, targetLevel) {
  const skill = SKILLS[skillId];
  if (!skill || targetLevel < 1) return { gold: 0, skillBooks: 0 };
  const rarityMult = RARITY_COST_MULTIPLIER[skill.unlockRarity] || 1;
  const bookBase = skill.type === 'ultimate' ? 2 : 1;
  const goldBase = skill.type === 'ultimate' ? 520 : 260;
  return {
    skillBooks: Math.max(1, Math.ceil(bookBase * targetLevel * rarityMult)),
    gold: Math.max(100, Math.round(goldBase * targetLevel * rarityMult)),
  };
}

/** 从 fromLevel 升到 toLevel（不含 from，含 to）的累计消耗 */
export function cumulativeSkillUpgradeCost(skillId, fromLevel, toLevel) {
  let gold = 0;
  let skillBooks = 0;
  for (let L = fromLevel + 1; L <= toLevel; L++) {
    const c = calcSkillUpgradeCost(skillId, L);
    gold += c.gold;
    skillBooks += c.skillBooks;
  }
  return { gold, skillBooks };
}

export function upgradeSkill(pet, resources, skillId) {
  const skill = SKILLS[skillId];
  if (!skill) return { success: false, message: t('svc.skill.notExist') };
  if (!canUpgradeSkill(skillId)) return { success: false, message: t('svc.skill.notUpgradeable') };
  const currentLevel = getSkillLevel(pet, skillId);
  if (currentLevel >= SKILL_MAX_LEVEL) return { success: false, message: t('svc.skill.maxLevel') };
  const targetLevel = currentLevel + 1;
  const cost = calcSkillUpgradeCost(skillId, targetLevel);
  if (!ResourceService.hasEnough(resources, cost)) {
    return { success: false, message: t('svc.skill.insufficient', { books: cost.skillBooks, gold: cost.gold }), cost };
  }
  return {
    success: true,
    updatedPet: { ...pet, skillLevels: { ...(pet.skillLevels || {}), [skillId]: targetLevel } },
    newResources: ResourceService.deduct(resources, cost),
    skill, level: targetLevel, cost,
    message: t('svc.skill.upgraded', { name: skill.name, level: targetLevel }),
  };
}

/** 连续升级至 targetLevel（含材料校验） */
export function upgradeSkillToLevel(pet, resources, skillId, targetLevel) {
  let p = pet;
  let r = resources;
  const cap = Math.min(SKILL_MAX_LEVEL, targetLevel);
  while (getSkillLevel(p, skillId) < cap) {
    const res = upgradeSkill(p, r, skillId);
    if (!res.success) return { success: false, message: res.message, pet: p, resources: r };
    p = res.updatedPet;
    r = res.newResources;
  }
  return { success: true, pet: p, resources: r };
}

export function upgradeSkillToMaxAffordable(pet, resources, skillId) {
  return upgradeSkillToLevel(pet, resources, skillId, SKILL_MAX_LEVEL);
}

export function setPetSpecialization(pet, specializationId) {
  return { ...pet, specialization: getSpecializationConfig(specializationId).id };
}

export function canChangeSpecialization(pet) {
  return Number(pet?.level || 0) >= SPECIALIZATION_UNLOCK_LEVEL;
}
