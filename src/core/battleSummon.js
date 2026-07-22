/**
 * 召唤单位：从主人属性派生独立战斗实体（接入 createCombatant）
 */

import { createCombatant } from './battleCombatant.js';
import { SUMMON_TEMPLATES } from '../config/summonTemplates.js';
import { getPathForSpecies } from '../config/paths.config.js';
import { buildSummonDisplayName } from '../i18n/displayUnits.js';

function buildSummonTemplateStats(owner, def) {
  const inh = def.inherit;
  return {
    hp: Math.max(12, Math.floor(owner.maxHp * inh.hp + owner.atk * 0.08)),
    atk: Math.max(8, Math.floor(owner.atk * inh.atk)),
    def: Math.max(6, Math.floor(owner.def * inh.def)),
    spd: Math.max(10, Math.floor(owner.spd * inh.spd)),
    crit: Math.min(95, Math.floor((owner.crit || 0) * inh.crit)),
    critDmg: Math.floor((owner.critDmg || 150) * inh.critDmg),
    elementAffinity: 50,
    growth: 80,
  };
}

/**
 * @param {object} owner - 战斗单位（已有 maxHp/atk/def/spd/crit）
 * @param {object} pet - 存档宠物快照（等级/专精等）
 * @param {string} templateKey - SUMMON_TEMPLATES 键
 * @param {boolean} isPlayerSide
 */
export function createSummonCombatant(owner, pet, templateKey, isPlayerSide) {
  const def = SUMMON_TEMPLATES[templateKey];
  if (!def) throw new Error(`unknown summon template ${templateKey}`);

  const baseStats = buildSummonTemplateStats(owner, def);
  const rawName = def.namePattern(owner.name);
  const name = buildSummonDisplayName(def.id, owner.name, rawName);
  const path = def.battlePath || getPathForSpecies(pet?.speciesId || 'shenying');

  const entity = {
    id: `summon_${owner.entityId || owner.name}_${templateKey}_${Date.now()}`,
    name,
    speciesId: def.id,
    /** 敌方侧召唤走 createCombatant(..., false) 的 entity.baseStats 分支 */
    baseStats,
    level: pet?.level || owner.level || 1,
    rarity: 'common',
    mood: 'calm',
    loyalty: 100,
    element: owner.element,
    battlePath: path,
    skills: [...def.skills],
    ultimateSkill: null,
    specialization: 'balanced',
    skillLevels: {},
    talents: [],
    inventory: null,
    template: {
      id: def.id,
      baseStats,
      skills: def.skills,
      element: owner.element,
      battlePath: path,
    },
    eidolon: 0,
    characterTemplateId: null,
    traceMajorUnlocks: {},
  };

  const c = createCombatant(entity, isPlayerSide, {
    teamBondPets: null,
    allPets: null,
    summonSkipBond: true,
  });
  if (def.fixedSpd) c.spd = def.fixedSpd;
  c.isSummon = true;
  c.summonTemplateId = def.id;
  c.summonerEntityId = owner.entityId ?? owner.id;
  c.summonerName = owner.name;
  c.actionGauge = c.actionGauge ?? 0;
  if (def.untargetable) c.untargetable = true;
  if (def.ignoreDamage) c.ignoreDamage = true;
  return c;
}
