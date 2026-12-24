/**
 * 追击：队友攻击后巡猎命途概率追加普攻；毁灭暴击追加一段
 */

import { t } from '../i18n/index.js';
import { executeSkill } from './battleSkill.js';
import { PATH_IDS } from '../config/paths.config.js';
import { BATTLE_EVENT_TYPES } from './battleEventBus.js';

function isSameCombatant(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  const ia = a.entityId ?? a.id;
  const ib = b.entityId ?? b.id;
  if (ia != null && ib != null && String(ia) === String(ib)) return true;
  return false;
}

export function runFollowUpChain(ctx, actor, target, skillId, skillResult) {
  const logs = [];
  if (ctx?.skipFollowUp || actor._skipFollowUpChain) return logs;
  if (!skillResult || (skillResult.damage || 0) <= 0) return logs;
  if (!actor.isPlayer) return logs;

  const allies = [...(ctx.playerCombatants || []), ...(ctx.playerSummons || [])];
  const enemies = ctx.enemyFrontline || [];

  const pickEnemy = () => {
    if (target && target.currentHp > 0 && !target.isPlayer) return target;
    return enemies.find(e => e.currentHp > 0 && !e.isPlayer);
  };

  for (const ally of allies) {
    if (ally.currentHp <= 0 || isSameCombatant(ally, actor)) continue;
    if (ally.battlePath !== PATH_IDS.hunt) continue;
    if (Math.random() > 0.28) continue;
    const followUpTarget = pickEnemy();
    if (!followUpTarget) continue;
    ally._skipFollowUpChain = true;
    const { logs: fl } = executeSkill(ally, followUpTarget, 'basic_attack', ctx.battleCtx ?? null);
    ally._skipFollowUpChain = false;
    if (ctx.battleCtx?.events) {
      const ev = ctx.battleCtx.events.emit(BATTLE_EVENT_TYPES.FOLLOW_UP, { ally: ally.name, target: followUpTarget.name });
      if (ev) logs.push(ev);
    }
    logs.push(t('battle.fu.hunt', { name: ally.name }));
    logs.push(...fl);
  }

  if (actor.battlePath === PATH_IDS.destruction && skillResult.hadCrit && Math.random() < 0.22) {
    const followUpTarget = pickEnemy();
    if (followUpTarget) {
      actor._skipFollowUpChain = true;
      const { logs: fl } = executeSkill(actor, followUpTarget, 'basic_attack', ctx.battleCtx ?? null);
      actor._skipFollowUpChain = false;
      if (ctx.battleCtx?.events) {
        const ev = ctx.battleCtx.events.emit(BATTLE_EVENT_TYPES.FOLLOW_UP, { ally: actor.name, target: followUpTarget.name });
        if (ev) logs.push(ev);
      }
      logs.push(t('battle.fu.dest', { name: actor.name }));
      logs.push(...fl);
    }
  }

  return logs;
}
