/**
 * 元素异常联动：施加 / 扩散 / 回合处理（技能 element 先规范化到 7 属性）
 */

import { migrateElement } from './elementRegistry.js';
import { t } from '../i18n/index.js';

export function applyElementalAnomaly(attacker, defender, skill, logs, applyIncomingDamage) {
  if (!skill?.element) return;
  const chanceBase = skill.type === 'ultimate' ? 0.9
    : skill.type === 'active' ? 0.65
    : (skill.type === 'heal' || skill.type === 'buff' || skill.type === 'debuff') ? 0.55
    : 0.35;
  const chanceBonus = attacker.specializationBonuses?.ailmentChance || 0;
  const triggerChance = Math.min(1, chanceBase + chanceBonus);
  if (Math.random() > triggerChance) return;

  const el = migrateElement(skill.element);

  switch (el) {
    case 'fire':
      if (!defender.isBurning || defender.burnDuration < 3) {
        defender.isBurning = true;
        defender.burnDuration = Math.max(defender.burnDuration || 0, 3);
        defender.burnDamageRate = Math.max(defender.burnDamageRate || 0.05, 0.06);
        defender.burnLabel = t('battle.label.burn');
        logs.push(t('battle.elem.fireIgnite', { name: defender.name }));
      }
      if ((defender.elementalStatuses?.windshear || 0) > 0) {
        defender.elementalStatuses.windshear = 0;
        const result = applyIncomingDamage(defender, Math.max(1, Math.floor(defender.maxHp * 0.05)));
        logs.push(t('battle.elem.fireDetonate', { n: result.hpDamage }));
      }
      break;
    case 'water':
    case 'ice':
      defender.elementalStatuses.soaked = Math.max(defender.elementalStatuses.soaked || 0, 2);
      logs.push(t('battle.elem.soaked', { name: defender.name }));
      if (defender.isBurning) {
        defender.isBurning = false;
        defender.burnDuration = 0;
        defender.burnDamageRate = 0.05;
        defender.burnLabel = t('battle.label.burn');
        defender.debuffs.push({ stat: 'atk', value: -0.15, duration: 2 });
        logs.push(t('battle.elem.steam', { name: defender.name }));
      }
      break;
    case 'wind':
      defender.elementalStatuses.windshear = Math.max(defender.elementalStatuses.windshear || 0, 2);
      logs.push(t('battle.elem.windMark', { name: defender.name }));
      extendElementalStatus(defender, logs);
      break;
    case 'thunder':
      defender.elementalStatuses.shocked = Math.max(defender.elementalStatuses.shocked || 0, 2);
      logs.push(t('battle.elem.shock', { name: defender.name }));
      if ((defender.elementalStatuses.soaked || 0) > 0) {
        defender.elementalStatuses.soaked = 0;
        defender.isStunned = true;
        defender.stunDuration = Math.max(defender.stunDuration || 0, 1);
        const result = applyIncomingDamage(defender, Math.max(1, Math.floor(defender.maxHp * 0.06)));
        logs.push(t('battle.elem.paralyze', { n: result.hpDamage }));
      }
      break;
    case 'light':
    case 'quantum':
      attacker.elementalStatuses.radiance = Math.max(attacker.elementalStatuses.radiance || 0, 2);
      logs.push(t('battle.elem.radianceGain', { name: attacker.name }));
      if ((defender.elementalStatuses.shadowblight || 0) > 0) {
        defender.elementalStatuses.shadowblight = 0;
        const result = applyIncomingDamage(defender, Math.max(1, Math.floor(defender.maxHp * 0.07)));
        const shield = Math.max(1, Math.floor(attacker.maxHp * 0.05 * (1 + (attacker.specializationBonuses?.shieldPower || 0))));
        attacker.shield += shield;
        logs.push(t('battle.elem.radianceBurst', { dmg: result.hpDamage, shield }));
      }
      break;
    case 'dark':
    case 'imaginary':
      defender.elementalStatuses.shadowblight = Math.max(defender.elementalStatuses.shadowblight || 0, 2);
      logs.push(t('battle.elem.shadowblight', { name: defender.name }));
      if ((defender.elementalStatuses.radiance || 0) > 0) {
        defender.elementalStatuses.radiance = 0;
        const heal = Math.max(1, Math.floor(attacker.maxHp * 0.06));
        attacker.currentHp = Math.min(attacker.maxHp, attacker.currentHp + heal);
        if (defender.shield > 0) {
          const stolen = Math.min(defender.shield, Math.max(1, Math.floor(defender.shield * 0.4)));
          defender.shield -= stolen;
          logs.push(t('battle.elem.shadowSteal', { name: defender.name, shield: stolen }));
        }
        logs.push(t('battle.elem.shadowDrain', { name: attacker.name, heal }));
      }
      break;
    case 'physical':
      defender.debuffs.push({ stat: 'def', value: -0.08, duration: 2 });
      logs.push(t('battle.elem.physicalBreak', { name: defender.name }));
      break;
    default:
      break;
  }
}

function extendElementalStatus(defender, logs) {
  const candidates = [
    { key: 'isBurning', label: defender.burnLabel || t('battle.label.burn') },
    { key: 'shocked', label: t('battle.label.shocked') },
    { key: 'soaked', label: t('battle.label.soaked') },
    { key: 'shadowblight', label: t('battle.label.shadowblight') },
  ];
  for (const candidate of candidates) {
    if (candidate.key === 'isBurning' && defender.isBurning) {
      defender.burnDuration += 1;
      logs.push(t('battle.elem.windSpread', { label: candidate.label }));
      return;
    }
    if (candidate.key !== 'isBurning' && (defender.elementalStatuses?.[candidate.key] || 0) > 0) {
      defender.elementalStatuses[candidate.key] += 1;
      logs.push(t('battle.elem.windSpread', { label: candidate.label }));
      return;
    }
  }
}

export function processElementalStatuses(combatant, logs, applyIncomingDamage) {
  if (!combatant.elementalStatuses) return;

  if (combatant.elementalStatuses.shocked > 0) {
    const extraRate = combatant.elementalStatuses.windshear > 0 ? 0.01 : 0;
    const result = applyIncomingDamage(combatant, Math.max(1, Math.floor(combatant.maxHp * (0.03 + extraRate))));
    logs.push(t('battle.elem.shockTick', {
      name: combatant.name,
      dmg: result.hpDamage,
      shield: result.absorbed > 0 ? t('battle.shieldAbsorb', { n: result.absorbed }) : '',
    }));
    combatant.elementalStatuses.shocked -= 1;
    if (combatant.elementalStatuses.shocked <= 0) logs.push(t('battle.elem.shockEnd', { name: combatant.name }));
  }

  if (combatant.elementalStatuses.radiance > 0) {
    const heal = Math.max(1, Math.floor(combatant.maxHp * 0.03));
    combatant.currentHp = Math.min(combatant.maxHp, combatant.currentHp + heal);
    combatant.currentMp = Math.min(combatant.maxMp, combatant.currentMp + 5);
    logs.push(t('battle.elem.radianceTick', { name: combatant.name, heal }));
    combatant.elementalStatuses.radiance -= 1;
    if (combatant.elementalStatuses.radiance <= 0) logs.push(t('battle.elem.radianceEnd', { name: combatant.name }));
  }

  for (const key of ['soaked', 'windshear', 'shadowblight', 'entangled', 'imprisoned']) {
    if ((combatant.elementalStatuses[key] || 0) <= 0) continue;
    combatant.elementalStatuses[key] -= 1;
    if (combatant.elementalStatuses[key] <= 0) {
      const label = {
        soaked: t('battle.label.soaked'),
        windshear: t('battle.label.windshear'),
        shadowblight: t('battle.label.shadowblight'),
        entangled: t('battle.label.entangled'),
        imprisoned: t('battle.label.imprisoned'),
      }[key];
      logs.push(t('battle.elem.statusEnd', { name: combatant.name, label }));
    }
  }
}
