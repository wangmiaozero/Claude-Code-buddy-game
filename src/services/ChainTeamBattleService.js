/**
 * 编队连续战斗：跨场次继承 HP/MP，沿用编队结算
 */

import { CHAIN_BONUS_PER_WIN, CHAIN_BONUS_MAX, BATTLE_STAMINA_COST, ELITE_STAMINA_COST } from '../config/game.config.js';
import { startTeamBattle, runTeamBattle } from './TeamBattleService.js';
import { settleTeamBattle } from './TeamBattleSettlement.js';
import { snapshotTeamCarry, snapshotParticipation } from './teamBattleCarry.js';
import { BattleService } from './BattleService.js';

function getStaminaCost(battleType) {
  return battleType === 'elite' ? ELITE_STAMINA_COST : BATTLE_STAMINA_COST;
}

export async function runChainTeamBattle(teamPets, resources, battleType, count, hooks, options = {}) {
  const normalizedHooks = typeof hooks === 'function'
    ? { onRoundEnd: hooks }
    : (hooks || {});
  const {
    onRoundStart = null,
    onTurn = null,
    onRoundEnd = null,
  } = normalizedHooks;

  const results = [];
  let currentTeam = teamPets;
  let currentResources = resources;
  let consecutiveWins = 0;
  let totalExp = 0;
  let totalDrops = {};
  let wins = 0;
  let losses = 0;
  const maxCount = typeof count === 'number' ? count : 999;
  let currentCarryState = options.carryState || null;

  for (let i = 0; i < maxCount; i++) {
    const staminaCost = getStaminaCost(battleType);
    if ((currentResources.stamina || 0) < staminaCost) {
      results.push({ stopped: 'stamina' });
      break;
    }

    const startResult = startTeamBattle(currentTeam, currentResources, battleType, {
      inventory: options.inventory,
      allPets: options.allPets,
      carryState: currentCarryState,
      chainRound: i + 1,
      teamBondPets: options.teamBondPets ?? currentTeam,
    });

    if (!startResult.success) {
      results.push({ stopped: 'no_enemy' });
      break;
    }

    const {
      enemies,
      playerCombatants,
      enemyFrontline,
      enemyReserve,
      isRareEncounter,
      startLogs = [],
    } = startResult;

    if (onRoundStart) {
      await onRoundStart(i + 1, enemies, isRareEncounter);
    }
    if (startLogs.length > 0 && onTurn) {
      await onTurn(i + 1, enemies, startLogs, isRareEncounter);
    }

    const battleResult = await runTeamBattle(
      playerCombatants,
      enemyFrontline,
      enemyReserve,
      onTurn ? async (lines) => onTurn(i + 1, enemies, lines, isRareEncounter) : null,
      { battleCtx: startResult.battleCtx, teamPets },
    );
    const { winner } = battleResult;

    const chainBonus = Math.min(consecutiveWins * CHAIN_BONUS_PER_WIN, CHAIN_BONUS_MAX);
    const participation = snapshotParticipation(battleResult.playerCombatants);
    const settlement = settleTeamBattle(currentTeam, currentResources, enemies, winner, battleType, {
      inventory: options.inventory,
      allPets: options.allPets,
      teamBondPets: options.teamBondPets ?? currentTeam,
      rollDropTable: BattleService._rollDropTable,
      chainBonus,
      isChain: true,
      participation,
    });
    const streakAfterRound = winner === 'player' ? consecutiveWins + 1 : 0;

    if (onRoundEnd) {
      await onRoundEnd(i + 1, enemies, battleResult.logs, winner, isRareEncounter, settlement, streakAfterRound);
    }

    const orderIds = currentTeam.map(p => p.id);
    const byId = new Map(settlement.updatedPets.map(p => [p.id, p]));
    currentTeam = orderIds.map(id => byId.get(id)).filter(Boolean);

    currentResources = settlement.newResources;
    currentCarryState = winner === 'player'
      ? snapshotTeamCarry(battleResult.playerCombatants)
      : null;

    if (winner === 'player') {
      wins++;
      consecutiveWins++;
    } else {
      losses++;
      consecutiveWins = 0;
      if (count === 'death') {
        results.push({ round: i + 1, winner, enemies, settlement, isRareEncounter });
        break;
      }
    }

    totalExp += settlement.expGained;
    for (const [k, v] of Object.entries(settlement.drops)) {
      totalDrops[k] = (totalDrops[k] || 0) + v;
    }

    results.push({ round: i + 1, winner, enemies, settlement, isRareEncounter });
  }

  return {
    results,
    summary: {
      total: results.filter(r => !r.stopped).length,
      wins,
      losses,
      totalExp,
      totalDrops,
    },
    finalTeamPets: currentTeam,
    finalResources: currentResources,
  };
}
