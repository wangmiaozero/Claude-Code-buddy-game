/**
 * 战斗主循环执行器（行动值时间轴 + SP/能量/插队终结技）
 */

import {
  executeSkill, processActorTurnStart, processActorTurnEnd, aiChooseSkill,
  checkBossPhaseTransition,
} from '../core/battle.js';
import {
  buildBattleStateLine, buildStatusLine,
  buildCooldownLine, buildSkillDeclaration, formatWinner,
} from './BattleLogger.js';
import { advanceTimelineAndPickActor, formatTimelineSnapshot } from '../core/battleActionTimeline.js';
import { formatUpcomingActors } from '../core/battleTimelinePreview.js';
import { runFollowUpChain } from '../core/battleFollowUp.js';
import { createBattleResourceContext } from '../core/battleResourceContext.js';
import { flushUltimateInterrupts } from '../core/battleUltimateInterrupt.js';
import { t } from '../i18n/index.js';

const MAX_ACTIONS = 200;

export async function runBattle(playerCombatant, enemyCombatant, onTurn = null, autoSelectSkill, battleCtx = null) {
  const allLogs = [];
  let actionIdx = 0;
  const ctxSp = battleCtx ?? createBattleResourceContext();

  playerCombatant.actionGauge = playerCombatant.actionGauge ?? 0;
  enemyCombatant.actionGauge = enemyCombatant.actionGauge ?? 0;

  const emitLogs = async (...items) => {
    const lines = items.flat().filter(line => line && `${line}`.trim());
    if (lines.length === 0) return;
    allLogs.push(...lines);
    if (onTurn) await onTurn(lines);
  };

  while (playerCombatant.currentHp > 0 && enemyCombatant.currentHp > 0 && actionIdx < MAX_ACTIONS) {
    await emitLogs(...flushUltimateInterrupts({
      playerCombatants: [playerCombatant],
      enemyFrontline: [enemyCombatant],
      battleCtx: ctxSp,
    }));

    const { actor, logs: tl } = advanceTimelineAndPickActor([playerCombatant, enemyCombatant]);
    if (!actor) break;
    actionIdx += 1;

    await emitLogs(
      `\n${t('battle.action.header', { n: actionIdx })}`,
      ...tl,
      formatTimelineSnapshot([playerCombatant, enemyCombatant]),
      formatUpcomingActors([playerCombatant, enemyCombatant]),
      buildBattleStateLine(playerCombatant, enemyCombatant, ctxSp),
      buildStatusLine(playerCombatant, enemyCombatant),
      buildCooldownLine(playerCombatant, enemyCombatant),
    );
    await emitLogs(checkBossPhaseTransition(enemyCombatant));

    await emitLogs(...processActorTurnStart(actor));
    if (actor.currentHp <= 0) {
      await emitLogs(...processActorTurnEnd(actor));
      continue;
    }

    const isPlayer = actor.isPlayer;
    const target = isPlayer ? enemyCombatant : playerCombatant;

    if (actor.isStunned) {
      await emitLogs(t('battle.stunned', { name: actor.name }));
      actor.turnsTaken++;
      await emitLogs(...processActorTurnEnd(actor));
      continue;
    }

    const skillId = isPlayer ? autoSelectSkill(actor, target, ctxSp) : aiChooseSkill(actor, target, ctxSp);
    await emitLogs(buildSkillDeclaration(actor, target, skillId, ctxSp));
    const result = executeSkill(actor, target, skillId, ctxSp);
    await emitLogs(result.logs);
    await emitLogs(checkBossPhaseTransition(target));
    await emitLogs(checkBossPhaseTransition(actor));

    await emitLogs(...flushUltimateInterrupts({
      playerCombatants: [playerCombatant],
      enemyFrontline: [enemyCombatant],
      battleCtx: ctxSp,
    }));

    const ctx = {
      playerCombatants: [playerCombatant],
      enemyFrontline: [enemyCombatant],
      skipFollowUp: false,
      battleCtx: ctxSp,
    };
    await emitLogs(runFollowUpChain(ctx, actor, target, skillId, result));

    actor.turnsTaken++;
    if (target.currentHp <= 0) await emitLogs(t('battle.fainted', { name: target.name }));
    await emitLogs(...processActorTurnEnd(actor));
    await emitLogs(buildBattleStateLine(playerCombatant, enemyCombatant, ctxSp), buildStatusLine(playerCombatant, enemyCombatant));
  }

  let winner;
  if (playerCombatant.currentHp <= 0 && enemyCombatant.currentHp <= 0) winner = 'draw';
  else if (playerCombatant.currentHp <= 0) winner = 'enemy';
  else if (enemyCombatant.currentHp <= 0) winner = 'player';
  else {
    winner = playerCombatant.currentHp >= enemyCombatant.currentHp ? 'player' : 'enemy';
    allLogs.push(t('battle.timeout'));
    if (onTurn) await onTurn([t('battle.timeout')]);
  }

  const finalLogs = [
    t('battle.endLine', {
      outcome: formatWinner(winner, playerCombatant.name, enemyCombatant.name),
      actions: actionIdx,
    }),
    buildBattleStateLine(playerCombatant, enemyCombatant, ctxSp),
  ];
  allLogs.push(...finalLogs);
  if (onTurn) await onTurn(finalLogs);

  return { winner, logs: allLogs, turns: actionIdx, battleCtx: ctxSp };
}
