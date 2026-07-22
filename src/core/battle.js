/**
 * 战斗引擎核心：回合阶段 / 再导出技能与受击
 */

import { t } from '../i18n/index.js';
import { tickDotsAtTurnStart } from './battleDotSystem.js';
import { processElementalStatuses } from './battleElemental.js';
import { recoverEnemyToughnessAfterBreak } from './battleToughness.js';
import { applyIncomingDamage } from './battleIncoming.js';
import { ensureCombatantEnergy } from './battleSpEnergy.js';

export { executeSkill, getAvailableSkills } from './battleSkill.js';
export { aiChooseSkill } from './battleSkillAi.js';
export { applyIncomingDamage } from './battleIncoming.js';
export { createCombatant } from './battleCombatant.js';
export { getBossOpeningLogs, checkBossPhaseTransition } from './battleBoss.js';

export function processActorTurnStart(combatant) {
  const logs = [];
  if (combatant.currentHp <= 0) return logs;
  recoverEnemyToughnessAfterBreak(combatant, logs);
  tickDotsAtTurnStart(combatant, applyIncomingDamage, logs);
  processElementalStatuses(combatant, logs, applyIncomingDamage);
  if (combatant.speciesId === 'warp_jingyuan') {
    ensureCombatantEnergy(combatant);
    if (combatant.currentEnergy > combatant.maxEnergy * 0.5) {
      combatant.buffs.push({ stat: 'atk', value: 0.2, duration: 1, mode: 'percent' });
      logs.push(t('battle.boss.dispel', { name: combatant.name }));
    }
  }
  return logs;
}

export function processActorTurnEnd(combatant) {
  const logs = [];
  if (combatant.currentHp <= 0) return logs;

  for (const skillId in combatant.skillCooldowns) {
    if (combatant.skillCooldowns[skillId] > 0) combatant.skillCooldowns[skillId]--;
  }

  combatant.buffs = combatant.buffs.map(b => ({ ...b, duration: b.duration - 1 })).filter(b => b.duration > 0);
  combatant.debuffs = combatant.debuffs.map(d => ({ ...d, duration: d.duration - 1 })).filter(d => d.duration > 0);

  if ((combatant.aventurineResistAura || 0) > 0) {
    combatant.aventurineResistAura = (combatant.aventurineResistAura || 0) - 1;
  }

  if (combatant.isStunned) {
    combatant.stunDuration--;
    if (combatant.stunDuration <= 0) {
      combatant.isStunned = false;
      logs.push(t('battle.recover.stun', { name: combatant.name }));
    }
  }

  const prevMp = combatant.currentMp;
  combatant.currentMp = Math.min(combatant.maxMp, combatant.currentMp + 10);
  if (combatant.currentMp > prevMp) {
    logs.push(t('battle.recover.mp', {
      name: combatant.name,
      n: combatant.currentMp - prevMp,
      c: combatant.currentMp,
      m: combatant.maxMp,
    }));
  }

  return logs;
}

/** @deprecated 使用 processActorTurnEnd；保留兼容旧引用 */
export function processTurnEnd(combatant) {
  return processActorTurnEnd(combatant);
}
