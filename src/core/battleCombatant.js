/**
 * 战斗单位创建：createCombatant
 */

import { calcAllStats } from './stats.js';
import { SKILLS } from '../config/skills.config.js';
import { MOOD_MULTIPLIER } from '../config/game.config.js';
import { calcEquipmentStats, applyEquipmentToStats, getLightConeEffectValue } from '../logic/EquipManager.js';
import { collectPassiveEffects } from './battleModifiers.js';
import { getBreakthroughBonus } from '../services/BreakthroughService.js';
import { calcBonds, applyBondBonus } from '../services/BondService.js';
import { getSpecializationConfig } from '../services/SkillGrowthService.js';
import { buildBossPhases } from './battleBoss.js';
import { getPathForSpecies, inferEnemyPath } from '../config/paths.config.js';
import { buildEnemyToughnessFields } from './battleToughness.js';
import { applyTemplateProgression } from './characterTemplateApply.js';
import { t } from '../i18n/index.js';
import { getDisplayUnitName } from '../i18n/displayUnits.js';

/**
 * 创建战斗单位（宠物或野怪）
 * @param {object} entity
 * @param {boolean} isPlayer
 * @param {object} [opts]
 * @param {object} [opts.allPets]      - 全部宠物列表（结算等）
 * @param {object[]} [opts.teamBondPets] - 编队羁绊范围；若提供则战斗内羁绊/共鸣以此为准
 * @param {number}  [opts.chainRound]  - 连战场次（chain_momentum 用）
 * @param {boolean} [opts.summonSkipBond] - 召唤物不参与编队羁绊
 */
export function createCombatant(entity, isPlayer = false, opts = {}) {
  const displayName = getDisplayUnitName(entity);
  const baseStats = isPlayer
    ? calcAllStats(entity.template.baseStats, entity.level, entity.rarity)
    : calcAllStats(entity.baseStats, entity.level, entity.rarity || 'common');
  const equipmentSummary = isPlayer && entity.inventory
    ? calcEquipmentStats(entity, entity.inventory)
    : { stats: null, lcEffects: [] };
  const specialization = isPlayer
    ? getSpecializationConfig(entity.specialization)
    : getSpecializationConfig('balanced');

  let stats = equipmentSummary.stats
    ? applyEquipmentToStats(baseStats, equipmentSummary.stats)
    : baseStats;

  if (isPlayer) {
    const btBonus = getBreakthroughBonus(entity);
    if (btBonus > 0) {
      stats = {
        ...stats,
        hp:  Math.floor(stats.hp  * (1 + btBonus)),
        atk: Math.floor(stats.atk * (1 + btBonus)),
        def: Math.floor(stats.def * (1 + btBonus)),
        spd: Math.floor(stats.spd * (1 + btBonus)),
      };
    }
  }

  let bondExpBonus = 0;
  let bondGoldBonus = 0;
  let bondEffectHit = 0;
  let bondEffectRes = 0;
  const bondScope = (opts.teamBondPets && opts.teamBondPets.length > 0)
    ? opts.teamBondPets
    : (opts.allPets && opts.allPets.length > 0 ? opts.allPets : null);
  if (isPlayer && bondScope && !opts.summonSkipBond) {
    const { totalBonus } = calcBonds(bondScope);
    if (Object.keys(totalBonus).length > 0) {
      stats = applyBondBonus(stats, totalBonus);
      bondExpBonus  = (totalBonus.exp_bonus  || 0);
      bondGoldBonus = (totalBonus.gold_bonus || 0);
      bondEffectHit = (totalBonus.effect_hit || 0) * 100;
      bondEffectRes = (totalBonus.effect_res || 0) * 100;
    }
  }

  let templateEffectHit = 0;
  if (isPlayer) {
    stats = {
      ...stats,
      hp: Math.floor(stats.hp * (1 + specialization.bonuses.hpPct)),
      atk: Math.floor(stats.atk * (1 + specialization.bonuses.atkPct)),
      def: Math.floor(stats.def * (1 + specialization.bonuses.defPct)),
      spd: Math.floor(stats.spd * (1 + specialization.bonuses.spdPct)),
    };
    const prog = applyTemplateProgression(entity, stats);
    stats = prog.stats;
    templateEffectHit = (prog.eidolonEffectHit || 0) + (prog.traceEffectHit || 0);
    entity._warpElemDmgPct = prog.warpElemDmgPct || 0;
    entity._warpEffectResFlat = prog.warpEffectResFlat || 0;
  }

  const skills = [...new Set(entity.skills || entity.template?.skills || ['basic_attack'])];
  const passiveEffects = collectPassiveEffects(skills, SKILLS);
  const critTalentBonus = isPlayer
    ? (entity.talents?.find(t => t.id === 'crit_bonus')?.value || 0) * 100
    : 0;
  const bossDamageBonus = getLightConeEffectValue(equipmentSummary.lcEffects, 'boss_dmg')?.value || 0;
  const skillMpRegen = getLightConeEffectValue(equipmentSummary.lcEffects, 'skill_mp_regen')?.value || 0;
  const lastStandRate = getLightConeEffectValue(equipmentSummary.lcEffects, 'last_stand')?.value || 0;
  const chainHealRate = getLightConeEffectValue(equipmentSummary.lcEffects, 'chain_heal')?.value || 0;
  let warpSkillUltMult = 1;
  let warpLordFollowMult = 1;
  let warpEnergyRegenMult = 1;
  let warpShieldCritDmgPct = 0;
  let warpVulnOnFollowUp = 0;
  for (const e of equipmentSummary.lcEffects || []) {
    if (e.type === 'warp_dawn') {
      warpSkillUltMult += e.skillUltPct || 0;
      warpLordFollowMult += e.lordFollowPct || 0;
    }
    if (e.type === 'warp_along_shore') {
      warpSkillUltMult += e.skillUltPct || 0;
    }
    if (e.type === 'warp_night') warpEnergyRegenMult += e.energyRegenPct || 0;
    if (e.type === 'warp_fate') {
      warpShieldCritDmgPct = (e.shieldCritDmgPct || 0);
      warpVulnOnFollowUp = e.vulnOnFollowUp || 0;
    }
  }
  const elementDamageBonus = (equipmentSummary.stats?.elem_dmg || 0) / 100
    + (isPlayer ? (entity._warpElemDmgPct || 0) : 0);
  const eqs = equipmentSummary.stats || {};
  const equipEffectHit = eqs.effect_hit || 0;
  const equipEffectRes = eqs.effect_res || 0;
  const breakDmg = (eqs.break_dmg || 0) / 100;
  const toughnessEff = (eqs.toughness_eff || 0) / 100;
  const actionDelay = (eqs.action_delay || 0) / 100;

  const moodMult = isPlayer ? (MOOD_MULTIPLIER[entity.mood] || 1.0) : 1.0;
  const loyaltyBonus = isPlayer ? 1 + Math.floor((entity.loyalty || 0) / 100) * 0.05 : 1.0;

  const awakeningPassive = isPlayer ? (entity.awakeningPassive || null) : null;
  const awakeningBossDmg = awakeningPassive === 'boss_slayer' ? 0.20 : 0;
  const chainMomentumBonus = (isPlayer && awakeningPassive === 'chain_momentum')
    ? Math.min(0.30, ((opts.chainRound || 1) - 1) * 0.03)
    : 0;

  const maxHp = Math.floor(stats.hp * moodMult * loyaltyBonus);
  const baseAtk = Math.floor(stats.atk * moodMult * loyaltyBonus * (1 + chainMomentumBonus));
  const bossPhases = !isPlayer && entity.isBoss ? buildBossPhases(entity) : null;
  const critRate = Math.min(100, stats.crit + critTalentBonus + passiveEffects.critBonus * 100 + specialization.bonuses.critFlat);
  const battlePath = isPlayer
    ? (entity.battlePath || entity.template?.battlePath || getPathForSpecies(entity.speciesId))
    : inferEnemyPath(entity);

  const enemyToughness = !isPlayer ? buildEnemyToughnessFields(entity) : null;

  return {
    name: displayName,
    rawName: entity.name,
    speciesId: entity.speciesId || entity.template?.id,
    element: enemyToughness?.element ?? (entity.element || entity.template?.element),
    isPlayer,
    maxHp,
    currentHp: maxHp,
    maxMp: 100,
    currentMp: Math.min(100, 50 + (specialization.bonuses.startingMp || 0)),
    atk: baseAtk,
    def: Math.floor(stats.def * moodMult * loyaltyBonus),
    spd: Math.floor(stats.spd * moodMult),
    crit: critRate,
    critDmg: stats.critDmg,
    skills,
    ultimateSkill: entity.ultimateSkill || entity.template?.ultimateSkill,
    skillLevels: { ...(entity.skillLevels || {}) },
    specialization: specialization.id,
    specializationBonuses: specialization.bonuses,
    passiveEffects,
    equipmentStats: equipmentSummary.stats,
    lightConeEffects: equipmentSummary.lcEffects,
    rewardExpBonus:  (equipmentSummary.stats?.exp_bonus  || 0) / 100 + bondExpBonus,
    rewardGoldBonus: (equipmentSummary.stats?.gold_bonus || 0) / 100 + bondGoldBonus,
    elementDamageBonus,
    warpSkillUltMult,
    warpLordFollowMult,
    warpEnergyRegenMult,
    warpShieldCritDmgPct,
    warpVulnOnFollowUp,
    bossDamageBonus: bossDamageBonus + awakeningBossDmg,
    skillMpRegen: skillMpRegen + (specialization.bonuses.skillMpRegenFlat || 0),
    lastStandRate,
    chainHealRate,
    shield: 0,
    aventurineResistAura: 0,
    lastStandUsed: false,
    buffs: [],
    debuffs: [],
    isStunned: false,
    stunDuration: 0,
    isBurning: false,
    burnDuration: 0,
    burnDamageRate: 0.05,
    burnLabel: t('battle.label.burn'),
    skillCooldowns: {},
    currentEnergy: 0,
    maxEnergy: Number.isFinite(entity.template?.maxEnergy) ? entity.template.maxEnergy : (entity.maxEnergy ?? 100),
    turnsTaken: 0,
    isBoss: Boolean(entity.isBoss),
    elementalStatuses: {
      soaked: 0, windshear: 0, shocked: 0, radiance: 0, shadowblight: 0,
      entangled: 0, imprisoned: 0,
    },
    bossPhases,
    bossPhaseIndex: 0,
    bossPhaseRotationIndex: 0,
    awakeningPassive,
    chainMomentumBonus,
    effectHit: isPlayer ? equipEffectHit + bondEffectHit + templateEffectHit : 0,
    effectRes: isPlayer ? equipEffectRes + bondEffectRes + (entity._warpEffectResFlat || 0) : 0,
    breakDmg: isPlayer ? breakDmg : 0,
    toughnessEff: isPlayer ? toughnessEff : 0,
    actionDelay: isPlayer ? actionDelay : 0,
    battlePath,
    actionGauge: 0,
    dotStacks: [],
    entityId: entity.id || entity.entityId,
    ...(enemyToughness || {}),
  };
}
