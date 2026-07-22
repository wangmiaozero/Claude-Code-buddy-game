/**
 * 战斗修饰器与辅助函数
 * 包含 buff/debuff 应用、状态效果、属性计算等内部逻辑
 */

import { registerBurnLikeDot } from './battleDotSystem.js';
import { applyActionForward, applyActionDelay } from './battleActionTimeline.js';
import { t } from '../i18n/index.js';

export function collectPassiveEffects(skillIds, SKILLS) {
  return skillIds.reduce((effects, skillId) => {
    const skill = SKILLS[skillId];
    if (!skill || skill.type !== 'passive') return effects;

    return {
      damageReduction: effects.damageReduction + (skill.effect?.damageReduction || 0),
      normalDmgBonus: effects.normalDmgBonus + (skill.effect?.normalDmgBonus || 0),
      critBonus: effects.critBonus + (skill.effect?.critBonus || 0),
    };
  }, {
    damageReduction: 0,
    normalDmgBonus: 0,
    critBonus: 0,
  });
}

export function getCombatStats(combatant) {
  const result = {
    atk: combatant.atk,
    def: combatant.def,
    spd: combatant.spd,
    crit: combatant.crit,
  };

  for (const modifier of [...combatant.buffs, ...combatant.debuffs]) {
    if (!modifier || modifier.duration <= 0 || result[modifier.stat] === undefined) continue;
    if (modifier.mode === 'flat') {
      result[modifier.stat] += modifier.value;
      continue;
    }
    result[modifier.stat] = Math.floor(result[modifier.stat] * (1 + modifier.value));
  }

  const elemental = combatant.elementalStatuses || {};
  if (elemental.soaked > 0) {
    result.spd = Math.floor(result.spd * 0.88);
  }
  if (elemental.shadowblight > 0) {
    result.def = Math.floor(result.def * 0.9);
  }
  if (elemental.radiance > 0) {
    result.def = Math.floor(result.def * 1.08);
    result.crit += 5;
  }

  result.crit = Math.max(0, Math.min(100, result.crit));
  return result;
}

export function applyPrimaryModifier(attacker, defender, effect, logs) {
  if (!effect?.stat || effect.value === undefined || !effect.duration) return;

  const applyToEnemy = effect.target === 'enemy' || effect.value < 0;
  const target = applyToEnemy ? defender : attacker;
  const collection = applyToEnemy ? target.debuffs : target.buffs;

  collection.push({
    stat: effect.stat,
    value: effect.value,
    duration: effect.duration,
  });
  logs.push(formatModifierLog(target.name, effect.stat, effect.value, 'ratio', effect.duration));
}

export function applySecondaryModifiers(attacker, defender, effect, logs) {
  if (!effect) return;

  if (effect.atkBuff) {
    attacker.buffs.push({
      stat: 'atk',
      value: effect.atkBuff,
      duration: effect.buffDuration || effect.duration || 2,
    });
    logs.push(formatModifierLog(attacker.name, 'atk', effect.atkBuff, 'ratio', effect.buffDuration || effect.duration || 2));
  }

  if (effect.spdBuff) {
    attacker.buffs.push({
      stat: 'spd',
      value: effect.spdBuff,
      duration: effect.buffDuration || effect.duration || 2,
    });
    logs.push(formatModifierLog(attacker.name, 'spd', effect.spdBuff, 'ratio', effect.buffDuration || effect.duration || 2));
  }

  if (effect.spdDebuff) {
    defender.debuffs.push({
      stat: 'spd',
      value: effect.spdDebuff,
      duration: effect.duration || effect.buffDuration || 2,
    });
    logs.push(formatModifierLog(defender.name, 'spd', effect.spdDebuff, 'ratio', effect.duration || effect.buffDuration || 2));
  }

  if (effect.critBuff) {
    attacker.buffs.push({
      stat: 'crit',
      value: effect.critBuff,
      duration: effect.buffDuration || effect.duration || 2,
      mode: 'flat',
    });
    logs.push(formatModifierLog(attacker.name, 'crit', effect.critBuff, 'flat', effect.buffDuration || effect.duration || 2));
  }

  if (effect.enemyDefDebuff) {
    defender.debuffs.push({
      stat: 'def',
      value: effect.enemyDefDebuff,
      duration: effect.duration || effect.buffDuration || 2,
    });
    logs.push(formatModifierLog(defender.name, 'def', effect.enemyDefDebuff, 'ratio', effect.duration || effect.buffDuration || 2));
  }

  if (effect.actionForward) {
    applyActionForward(attacker, effect.actionForward, logs);
  }
  if (effect.actionDelay) {
    applyActionDelay(defender, effect.actionDelay, logs);
  }
}

export function resolveStatusChance(baseChance, attacker, defender) {
  const hit = attacker?.effectHit || 0;
  const res = (defender?.effectRes || 0) + (defender?.aventurineResistAura > 0 ? 50 : 0);
  const delta = (hit - res) / 100;
  return Math.max(0, Math.min(0.98, baseChance + delta));
}

export function applyStun(attacker, defender, skill, logs) {
  if (!skill.effect?.stunChance) return;
  const chance = resolveStatusChance(skill.effect.stunChance, attacker, defender);
  if (Math.random() >= chance) return;
  defender.isStunned = true;
  defender.stunDuration = skill.effect.stunDuration || 1;
  logs.push(t('battle.status.stunApply', { name: defender.name, n: defender.stunDuration }));
}

export function applyDamageOverTime(attacker, defender, skill, logs) {
  if (!skill.effect?.burnChance) return;
  const chance = resolveStatusChance(skill.effect.burnChance, attacker, defender);
  if (Math.random() >= chance) return;
  defender.isBurning = true;
  defender.burnDuration = skill.effect.burnDuration || 3;
  defender.burnDamageRate = skill.effect.burnDmgRate || 0.05;
  defender.burnLabel = skill.effect.statusName || t('battle.label.burn');
  logs.push(t('battle.dot.burnApply', {
    name: defender.name,
    label: defender.burnLabel,
    turns: defender.burnDuration,
    pct: Math.floor(defender.burnDamageRate * 100),
  }));
  registerBurnLikeDot(defender, attacker);
}

export function formatModifierLog(targetName, stat, value, mode = 'ratio', duration = null) {
  const statLabel = t(`battle.statLong.${stat}`) || stat;

  const amount = mode === 'flat'
    ? `${Math.abs(value)}%`
    : `${Math.floor(Math.abs(value) * 100)}%`;

  const durationText = duration ? t('battle.modlog.duration', { n: duration }) : '';

  return value >= 0
    ? t('battle.modlog.up', { name: targetName, stat: statLabel, amount, duration: durationText })
    : t('battle.modlog.down', { name: targetName, stat: statLabel, amount, duration: durationText });
}

export function hasActivePositiveBuff(combatant) {
  return combatant.buffs.some(buff => buff.duration > 0 && buff.value > 0);
}

export function hasActiveDebuff(combatant) {
  return combatant.debuffs.some(debuff => debuff.duration > 0);
}

export function pickHighestImpactSkill(skills) {
  return [...skills].sort((a, b) => {
    const aScore = (a.damageMult || 0) + ((a.effect?.hits || 1) - 1) * 0.4 + (a.type === 'ultimate' ? 2 : 0);
    const bScore = (b.damageMult || 0) + ((b.effect?.hits || 1) - 1) * 0.4 + (b.type === 'ultimate' ? 2 : 0);
    return bScore - aScore;
  })[0];
}
