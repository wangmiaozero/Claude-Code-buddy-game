/**
 * 编队战斗（行动值时间轴，SP/能量/插队终结技与单宠战共用机制）
 */

import {
  executeSkill, processActorTurnStart, processActorTurnEnd, aiChooseSkill, getAvailableSkills, checkBossPhaseTransition,
} from '../core/battle.js';
import { SKILLS } from '../config/skills.config.js';
import { getEffectiveSkill } from '../services/SkillGrowthService.js';
import { buildSkillDeclaration } from './BattleLogger.js';
import { advanceTimelineAndPickActor, formatTimelineSnapshot } from '../core/battleActionTimeline.js';
import { formatUpcomingActors } from '../core/battleTimelinePreview.js';
import { runFollowUpChain } from '../core/battleFollowUp.js';
import { createBattleResourceContext } from '../core/battleResourceContext.js';
import { flushUltimateInterrupts } from '../core/battleUltimateInterrupt.js';
import { spawnInitialSummons } from '../core/battleSummonSpawn.js';
import {
  attachEnvironmentToCombatants,
  getTurbulenceLogsAndApply,
  registerTurbulenceTargets,
} from '../core/battleEnvironment.js';
import { t } from '../i18n/index.js';
import { buildTeamBattleStateLines } from './teamBattleRunnerUi.js';

const MAX_ACTIONS = 320;

function pickTarget(units) {
  const pool = units.filter(u => !u.untargetable);
  const base = pool.length ? pool : units;
  return [...base].sort((a, b) => a.currentHp - b.currentHp || b.spd - a.spd)[0];
}

function pickAllyForBuff(playerCombatants, playerSummons, self) {
  const pool = [...playerCombatants, ...playerSummons]
    .filter(u => u && u.currentHp > 0 && u !== self && !u.untargetable);
  if (pool.length === 0) return self;
  return pool.sort((a, b) => b.atk - a.atk)[0];
}

function pruneFrontline(frontline) {
  return frontline.filter(unit => unit.currentHp > 0);
}

function autoSelectPlayerSkill(player, enemy, battleCtx) {
  const available = getAvailableSkills(player, battleCtx);
  if (available.length === 0) return 'basic_attack';
  const heal = available.find(skill => skill.type === 'heal');
  if (heal && player.currentHp / player.maxHp < 0.4) return heal.id;
  const ult = available.find(skill => skill.type === 'ultimate');
  if (ult && (player.turnsTaken >= 2 || enemy.currentHp / enemy.maxHp < 0.55)) return ult.id;
  const active = available.find(skill => skill.type === 'active');
  if (active) return active.id;
  return available[0].id;
}

export async function runTeamBattle(playerCombatants, enemyFrontline, enemyReserve, onTurn = null, options = {}) {
  const { maxFrontEnemies = 5 } = options;
  const battleCtx = options.battleCtx ?? createBattleResourceContext();
  if (options.teamPets) battleCtx.teamPets = options.teamPets;
  battleCtx._playerCombatants = playerCombatants;
  battleCtx._playerSummons = null;
  battleCtx._enemyFrontline = enemyFrontline;
  battleCtx._enemySummons = null;

  const playerSummons = [];
  const enemySummons = [];
  battleCtx.summonState = { playerSummons, enemySummons };
  battleCtx._playerSummons = playerSummons;
  battleCtx._enemySummons = enemySummons;

  for (const p of playerCombatants) {
    const g = (p.lightConeEffects || []).find(e => e.type === 'warp_game');
    if (g) {
      battleCtx.partyCritFromGame = {
        ratePct: g.teamCritRatePct ?? 0,
        critDmgFlat: g.teamCritDmgFlat ?? 0,
      };
      break;
    }
  }

  /** 镜中故我：编队战中全队额外击破效率（与装备者面板击破特攻叠乘为独立加算项） */
  const hasPastSelf = playerCombatants.some(p =>
    (p.lightConeEffects || []).some(e => e.type === 'warp_past_self'));
  if (hasPastSelf) {
    const PARTY_BREAK_FLAT = 0.08;
    for (const p of playerCombatants) {
      p.breakDmg = (p.breakDmg || 0) + PARTY_BREAK_FLAT;
    }
  }

  // HSR：花火在队时我方战技点上限由 5 提升至 7（灵感一束）
  const hasSparkle = playerCombatants.some(u =>
    u?.speciesId === 'warp_sparkle' || u?.characterTemplateId === 'char_sparkle');
  if (hasSparkle) {
    battleCtx.maxPlayerSp = 7;
    battleCtx.playerSp = Math.min(battleCtx.maxPlayerSp, battleCtx.playerSp + 2);
  }

  const allLogs = [];
  let actionIdx = 0;

  const refillEnemies = (frontline, reserve, logs) => {
    while (frontline.length < maxFrontEnemies && reserve.length > 0) {
      const nextEnemy = reserve.shift();
      frontline.push(nextEnemy);
      logs.push(t('battle.summon.reinforce', { name: nextEnemy.name }));
    }
  };

  const emitLogs = async (...items) => {
    const lines = items.flat().filter(Boolean);
    if (lines.length === 0) return;
    allLogs.push(...lines);
    if (onTurn) await onTurn(lines);
  };

  await emitLogs(...spawnInitialSummons({
    teamPets: battleCtx.teamPets,
    playerCombatants,
    enemyFrontline,
    battleCtx,
  }));

  if (battleCtx.environment) {
    attachEnvironmentToCombatants(
      battleCtx.environment,
      playerCombatants,
      enemyFrontline,
      playerSummons,
      enemySummons,
    );
    registerTurbulenceTargets(battleCtx, playerCombatants, enemyFrontline);
  }

  for (const u of [...playerCombatants, ...enemyFrontline, ...playerSummons, ...enemySummons]) {
    u.actionGauge = u.actionGauge ?? 0;
  }

  while (getLiving(playerCombatants).length + getLiving(playerSummons).length > 0
    && (getLiving(enemyFrontline).length + getLiving(enemySummons).length > 0 || enemyReserve.length > 0)
    && actionIdx < MAX_ACTIONS) {
    enemyFrontline = pruneFrontline(enemyFrontline);
    refillEnemies(enemyFrontline, enemyReserve, []);
    battleCtx._enemyFrontline = enemyFrontline;

    const pool = [
      ...getLiving(playerCombatants),
      ...getLiving(playerSummons),
      ...getLiving(enemyFrontline),
      ...getLiving(enemySummons),
    ];
    if (pool.length === 0) break;

    await emitLogs(...flushUltimateInterrupts({ playerCombatants, enemyFrontline, battleCtx }));

    const { actor, logs: tl } = advanceTimelineAndPickActor(pool);
    if (!actor) break;
    actionIdx += 1;
    if (battleCtx.environment) {
      registerTurbulenceTargets(battleCtx, playerCombatants, enemyFrontline);
      await emitLogs(...getTurbulenceLogsAndApply(battleCtx, actionIdx));
    }

    await emitLogs(
      `\n${t('battle.action.header', { n: actionIdx })}`,
      ...tl,
      formatTimelineSnapshot(pool),
      formatUpcomingActors(pool),
      ...buildTeamBattleStateLines({
        playerCombatants,
        playerSummons,
        enemyFrontline,
        enemySummons,
        enemyReserveCount: enemyReserve.length,
        battleCtx,
      }),
    );

    for (const boss of getLiving(enemyFrontline).filter(u => !u.isPlayer && u.isBoss)) {
      await emitLogs(checkBossPhaseTransition(boss));
    }

    await emitLogs(...processActorTurnStart(actor));
    if (actor.currentHp <= 0) {
      await emitLogs(...processActorTurnEnd(actor));
      continue;
    }

    const opponents = actor.isPlayer
      ? [...getLiving(enemyFrontline), ...getLiving(enemySummons)]
      : [...getLiving(playerCombatants), ...getLiving(playerSummons).filter(u => !u.untargetable)];
    if (opponents.length === 0) break;

    if (actor.isStunned) {
      actor.turnsTaken++;
      await emitLogs(t('battle.stunned', { name: actor.name }));
      await emitLogs(...processActorTurnEnd(actor));
      continue;
    }

    if (actor.summonTemplateId === 'lightning_lord') {
      const segs = battleCtx?.jingLord?.segments || 0;
      if (segs <= 0) {
        actor.turnsTaken++;
        await emitLogs(t('battle.summon.lordWait'));
        await emitLogs(...processActorTurnEnd(actor));
        continue;
      }
    }

    const tempTarget = pickTarget(opponents);
    const skillId = actor.isPlayer ? autoSelectPlayerSkill(actor, tempTarget, battleCtx) : aiChooseSkill(actor, tempTarget, battleCtx);
    const skillPreview = getEffectiveSkill(skillId, actor) || SKILLS[skillId];
    let target = tempTarget;
    if (actor.isPlayer && skillPreview?.targetSide === 'ally') {
      target = pickAllyForBuff(playerCombatants, playerSummons, actor);
    }
    await emitLogs(buildSkillDeclaration(actor, target, skillId, battleCtx));
    const result = executeSkill(actor, target, skillId, battleCtx);
    actor.turnsTaken++;
    await emitLogs(result.logs);

    const ctx = {
      playerCombatants,
      playerSummons,
      enemyFrontline,
      enemySummons,
      skipFollowUp: false,
      battleCtx,
    };
    await emitLogs(runFollowUpChain(ctx, actor, target, skillId, result));

    await emitLogs(...flushUltimateInterrupts({ playerCombatants, enemyFrontline, battleCtx }));

    if (target.isBoss) await emitLogs(checkBossPhaseTransition(target));

    const extraLogs = [];
    if (target.currentHp <= 0) {
      extraLogs.push(t('battle.faintedMark', { name: target.name }));
      target._defeatedLogged = true;
    }
    enemyFrontline = pruneFrontline(enemyFrontline);
    refillEnemies(enemyFrontline, enemyReserve, extraLogs);
    battleCtx._enemyFrontline = enemyFrontline;
    await emitLogs(extraLogs);
    await emitLogs(...processActorTurnEnd(actor));
    await emitLogs(
      ...buildTeamBattleStateLines({
        playerCombatants,
        playerSummons,
        enemyFrontline,
        enemySummons,
        enemyReserveCount: enemyReserve.length,
        battleCtx,
      }),
    );
  }

  const playerAlive = getLiving(playerCombatants).length + getLiving(playerSummons).length;
  const enemyAlive = getLiving(enemyFrontline).length + getLiving(enemySummons).length + enemyReserve.length;
  const winner = playerAlive > 0 && enemyAlive === 0
    ? 'player'
    : playerAlive === 0
      ? 'enemy'
      : getLiving(playerCombatants).reduce((sum, unit) => sum + unit.currentHp, 0)
          + getLiving(playerSummons).reduce((sum, unit) => sum + unit.currentHp, 0)
        >= getLiving(enemyFrontline).reduce((sum, unit) => sum + unit.currentHp, 0)
          + getLiving(enemySummons).reduce((sum, unit) => sum + unit.currentHp, 0)
        ? 'player'
        : 'enemy';

  const outcome = winner === 'player'
    ? t('battle.teamWins.player')
    : winner === 'enemy' ? t('battle.teamWins.enemy') : t('battle.teamWins.draw');
  await emitLogs(t('battle.endLine', { outcome, actions: actionIdx }));

  return {
    winner,
    logs: allLogs,
    turns: actionIdx,
    playerCombatants,
    enemyFrontline,
    enemyReserve,
    battleCtx,
    playerSummons,
    enemySummons,
  };
}

function getLiving(units) {
  return units.filter(unit => unit.currentHp > 0);
}
