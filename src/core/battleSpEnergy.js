/**
 * SP / 能量：战技点与终结技资源（与 battleResourceContext 配合）
 */

import { t } from '../i18n/index.js';
import { addSp, consumeSp, getSp, getMaxSp } from './battleResourceContext.js';

export const DEFAULT_MAX_ENERGY = 100;
/** HSR 口径：每次行动一次性回能；非按 hit 计 */
export const ENERGY_ON_ACTION_NORMAL = 20;
export const ENERGY_ON_ACTION_SKILL = 30;
export const ENERGY_ON_ACTION_ULTIMATE = 5;
export const ENERGY_ON_ACTION_TAKEN = 10;
export const ENERGY_ON_KILL = 10;

/** @deprecated 保留导出以兼容老调用，转入按行动发放 */
export const ENERGY_ON_HIT_ATTACK = 20;
export const ENERGY_ON_HIT_TAKEN = 10;

export function getSpCost(skill) {
  if (!skill) return 0;
  if (skill.type === 'normal' || skill.type === 'passive' || skill.type === 'ultimate') return 0;
  return skill.spCost != null ? skill.spCost : 1;
}

export function ensureCombatantEnergy(unit) {
  if (unit.maxEnergy == null) unit.maxEnergy = DEFAULT_MAX_ENERGY;
  if (unit.currentEnergy == null) unit.currentEnergy = 0;
}

export function addEnergy(unit, amount) {
  ensureCombatantEnergy(unit);
  unit.currentEnergy = Math.min(unit.maxEnergy, unit.currentEnergy + amount);
}

export function canAffordSkill(attacker, skill, battleCtx) {
  ensureCombatantEnergy(attacker);
  if (skill.type === 'ultimate') {
    return attacker.currentEnergy >= attacker.maxEnergy;
  }
  const cost = getSpCost(skill);
  if (cost <= 0) return true;
  return getSp(attacker, battleCtx) >= cost;
}

/**
 * 尝试扣除战技点或能量；成功则返回 true
 */
export function commitSkillCost(attacker, skill, battleCtx) {
  ensureCombatantEnergy(attacker);
  if (skill.type === 'ultimate') {
    if (attacker.currentEnergy < attacker.maxEnergy) return false;
    attacker.currentEnergy = 0;
    return true;
  }
  const cost = getSpCost(skill);
  if (cost <= 0) return true;
  return consumeSp(attacker, battleCtx, cost);
}

export function grantSpOnNormal(attacker, battleCtx, logs) {
  const prev = getSp(attacker, battleCtx);
  addSp(attacker, battleCtx, 1);
  const next = getSp(attacker, battleCtx);
  const side = attacker.isPlayer ? t('battle.side.ally') : t('battle.side.enemy');
  if (next > prev) {
    logs.push(t('battle.sp.grant', {
      side,
      b: prev,
      a: next,
      max: getMaxSp(attacker, battleCtx),
    }));
  }
}

/**
 * HSR 口径：按「行动」而非「段」发放能量
 *   普攻 +20 / 战技 +30 / 终结技 +5 / 受击 +10
 * skillType 取自 skill.type：'normal' | 'active' | 'ultimate' | 其他（同战技处理）
 */
export function grantEnergyFromAction(attacker, defender, battleCtx, skillType, totalHpDamage, logs) {
  if (!battleCtx) return;
  ensureCombatantEnergy(attacker);
  ensureCombatantEnergy(defender);
  let atkGain = ENERGY_ON_ACTION_SKILL;
  if (skillType === 'normal') atkGain = ENERGY_ON_ACTION_NORMAL;
  else if (skillType === 'ultimate') atkGain = ENERGY_ON_ACTION_ULTIMATE;
  const defGain = totalHpDamage > 0 ? ENERGY_ON_ACTION_TAKEN : 0;
  if (atkGain > 0 && !attacker.isSummon) {
    const before = attacker.currentEnergy;
    const mult = attacker.warpEnergyRegenMult && attacker.warpEnergyRegenMult > 1
      ? attacker.warpEnergyRegenMult
      : 1;
    const gain = Math.max(1, Math.floor(atkGain * mult));
    addEnergy(attacker, gain);
    logs.push(t('battle.en.grant', {
      name: attacker.name,
      g: gain,
      b: before,
      a: attacker.currentEnergy,
      max: attacker.maxEnergy,
      tag: mult > 1 ? t('battle.en.night') : t('battle.en.nightNo'),
    }));
  }
  if (defGain > 0 && defender.currentHp > 0 && !defender.isSummon) {
    const before = defender.currentEnergy;
    addEnergy(defender, defGain);
    logs.push(t('battle.en.taken', {
      name: defender.name,
      g: defGain,
      b: before,
      a: defender.currentEnergy,
      max: defender.maxEnergy,
    }));
  }
}

/** @deprecated 向后兼容：转发到 grantEnergyFromAction（按行动一次） */
export function grantEnergyFromHits(attacker, defender, battleCtx, _hitCount, totalHpDamage, logs) {
  grantEnergyFromAction(attacker, defender, battleCtx, 'active', totalHpDamage, logs);
}

export function grantEnergyOnKill(killer, battleCtx, logs) {
  if (!battleCtx) return;
  ensureCombatantEnergy(killer);
  const before = killer.currentEnergy;
  addEnergy(killer, ENERGY_ON_KILL);
  logs.push(t('battle.en.kill', {
    name: killer.name,
    g: ENERGY_ON_KILL,
    b: before,
    a: killer.currentEnergy,
    max: killer.maxEnergy,
  }));
}
