/**
 * 终结技插队：能量满时可在时间轴主回合外立即施放（有次数上限防死循环）
 */

import { t } from '../i18n/index.js';
import { SKILLS } from '../config/skills.config.js';
import { getEffectiveSkill } from '../services/SkillGrowthService.js';
import { executeSkill } from './battleSkill.js';
import { runFollowUpChain } from './battleFollowUp.js';
import { ensureCombatantEnergy } from './battleSpEnergy.js';
import { buildSkillDeclaration } from '../services/BattleLogger.js';

function pickTargetPlayer(playerCombatants) {
  const living = playerCombatants.filter(u => u.currentHp > 0);
  if (living.length === 0) return null;
  return [...living].sort((a, b) => a.currentHp - b.currentHp || b.spd - a.spd)[0];
}

function pickTargetEnemy(enemyFrontline) {
  const living = enemyFrontline.filter(u => u.currentHp > 0);
  if (living.length === 0) return null;
  return [...living].sort((a, b) => a.currentHp - b.currentHp || b.spd - a.spd)[0];
}

export function flushUltimateInterrupts({
  playerCombatants,
  enemyFrontline,
  battleCtx,
  maxBurst = 6,
}) {
  const logs = [];
  if (!battleCtx) return logs;

  let burst = 0;
  while (burst < maxBurst) {
    burst++;
    const pool = [...playerCombatants, ...enemyFrontline].filter(u => u.currentHp > 0 && u.ultimateSkill);
    const ready = [];
    for (const u of pool) {
      ensureCombatantEnergy(u);
      const sk = getEffectiveSkill(u.ultimateSkill, u) || SKILLS[u.ultimateSkill];
      if (sk && sk.type === 'ultimate' && u.currentEnergy >= u.maxEnergy) ready.push(u);
    }
    if (ready.length === 0) break;

    ready.sort((a, b) => {
      if (a.isPlayer !== b.isPlayer) return a.isPlayer ? -1 : 1;
      return (b.spd || 0) - (a.spd || 0);
    });

    const unit = ready[0];
    const skillId = unit.ultimateSkill;
    const skill = getEffectiveSkill(skillId, unit) || SKILLS[skillId];
    if (!skill || skill.type !== 'ultimate') {
      unit.currentEnergy = Math.max(0, unit.currentEnergy - 1);
      continue;
    }

    const target = unit.isPlayer ? pickTargetEnemy(enemyFrontline) : pickTargetPlayer(playerCombatants);
    if (!target) break;

    logs.push(t('battle.ult.insert', { name: unit.name, skill: skill.name }));
    logs.push(...buildSkillDeclaration(unit, target, skillId, battleCtx));
    const result = executeSkill(unit, target, skillId, battleCtx, { skipEnergyGain: true });
    logs.push(...result.logs);

    const ctx = {
      playerCombatants,
      enemyFrontline,
      skipFollowUp: false,
      battleCtx,
    };
    logs.push(...runFollowUpChain(ctx, unit, target, skillId, result));
  }

  return logs;
}
