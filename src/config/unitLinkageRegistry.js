/**
 * 角色联动底座：宠物 species → 命途/技能包/行迹包/星魂/光锥语义/标签（配置驱动）
 */

import { PET_TEMPLATES } from './pets.config.js';
import { getCharacterTemplate } from './characterTemplates.js';
import { getPathForSpecies } from './paths.config.js';
import { SKILLS } from './skills.config.js';

function skillSemanticTags(skillId) {
  const s = SKILLS[skillId];
  if (!s) return [];
  const t = [];
  const id = String(skillId);
  const ef = s.effect || {};
  if (ef.dotDamage || ef.burn || ef.bleedChance || ef.detonateDots) t.push('DoT');
  if (ef.healPercent || s.type === 'heal') t.push('治疗');
  if (ef.stunChance || s.type === 'debuff') t.push('妨害');
  if (ef.defPenetration) t.push('削韧');
  if (id.includes('follow') || id.includes('chain')) t.push('追击链信号');
  if (s.type === 'ultimate') t.push('终结技');
  if (s.type === 'active') t.push('战技');
  if (s.type === 'normal') t.push('普攻');
  return t;
}

export function buildUnitLinkageProfile(speciesId) {
  const pet = PET_TEMPLATES[speciesId];
  if (!pet) return null;
  const tpl = getCharacterTemplate(pet.characterTemplateId);
  const path = pet.battlePath || getPathForSpecies(speciesId);
  const skillIds = [...new Set([...(pet.skills || []), pet.ultimateSkill].filter(Boolean))];
  const tags = new Set();
  for (const sid of skillIds) {
    for (const x of skillSemanticTags(sid)) tags.add(x);
  }
  if (pet.series === 'divine') tags.add('高稀有');
  return {
    unitId: `pet:${speciesId}`,
    kind: 'pet',
    speciesId,
    element: pet.element,
    path,
    skillPack: skillIds,
    tracePackIds: Object.keys(tpl.traceMajor || {}),
    eidolonMax: Math.max(0, (tpl.eidolon?.length || 1) - 1),
    lightConeSemantic: ['匹配命途', '攻击向', '生存向'],
    semanticTags: [...tags],
    lcFitNotes: `光锥优先：与「${path}」命途加成一致；专精 ${pet.rarityBias || '任意'}`,
  };
}

export function listAllLinkageSpeciesIds() {
  return Object.keys(PET_TEMPLATES);
}
