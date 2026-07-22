/**
 * 连续战斗逻辑
 */

import { BATTLE_STAMINA_COST, ELITE_STAMINA_COST, CHAIN_BONUS_PER_WIN } from '../config/game.config.js';
import { settleBattle } from './BattleSettlement.js';

/**
 * 连续战斗（自动执行多场，返回汇总）
 * @param {object} pet
 * @param {object} resources
 * @param {string} battleType
 * @param {number|'stamina'|'death'} count
 * @param {object|function} hooks - 连战回调
 * @param {function} startBattle - BattleService.startBattle
 * @param {function} runBattle - BattleService.runBattle
 */
export async function runChainBattle(pet, resources, battleType, count, hooks, startBattle, runBattle, options = {}) {
  const normalizedHooks = typeof hooks === 'function'
    ? { onRoundEnd: hooks }
    : (hooks || {});
  const {
    onRoundStart = null,
    onTurn = null,
    onRoundEnd = null,
  } = normalizedHooks;
  const results = [];
  let currentPet = pet;
  let currentResources = resources;
  let consecutiveWins = 0;
  let totalExp = 0;
  let totalDrops = {};
  let wins = 0;
  let losses = 0;
  const maxCount = typeof count === 'number' ? count : 999;
  let currentCarryState = options.carryState || null;

  for (let i = 0; i < maxCount; i++) {
    const staminaCost = battleType === 'elite' ? ELITE_STAMINA_COST : BATTLE_STAMINA_COST;

    if ((currentResources.stamina || 0) < staminaCost) {
      results.push({ stopped: 'stamina' });
      break;
    }

    const startResult = startBattle(currentPet, currentResources, battleType, {
      inventory: options.inventory,
      carryState: currentCarryState,
      chainRound: i + 1,
      allPets: options.allPets,
    });
    if (!startResult.success) {
      results.push({ stopped: 'no_enemy' });
      break;
    }

    const {
      enemy,
      playerCombatant,
      enemyCombatant,
      isRareEncounter,
      startLogs = [],
    } = startResult;
    if (onRoundStart) {
      await onRoundStart(i + 1, enemy, isRareEncounter);
    }
    if (startLogs.length > 0 && onTurn) {
      await onTurn(i + 1, enemy, startLogs, isRareEncounter);
    }

    const battleResult = await runBattle(
      playerCombatant,
      enemyCombatant,
      onTurn ? async (lines) => onTurn(i + 1, enemy, lines, isRareEncounter) : null,
      startResult.battleCtx,
    );
    const { winner } = battleResult;

    const chainBonus = consecutiveWins * CHAIN_BONUS_PER_WIN;
    const settlement = settleBattle(
      currentPet, currentResources, enemy, winner, battleType,
      { isRareEncounter, chainBonus, inventory: options.inventory, allPets: options.allPets, isChain: true }
    );
    const streakAfterRound = winner === 'player' ? consecutiveWins + 1 : 0;

    if (onRoundEnd) {
      await onRoundEnd(i + 1, enemy, battleResult.logs, winner, isRareEncounter, settlement, streakAfterRound);
    }

    currentPet = settlement.updatedPet;
    currentResources = settlement.newResources;
    currentCarryState = winner === 'player'
      ? {
          currentHp: playerCombatant.currentHp,
          currentMp: playerCombatant.currentMp,
        }
      : null;

    if (winner === 'player') {
      wins++;
      consecutiveWins++;
    } else {
      losses++;
      consecutiveWins = 0;
      if (count === 'death') {
        results.push({ round: i + 1, winner, enemy, settlement, isRareEncounter });
        break;
      }
    }

    totalExp += settlement.expGained;
    for (const [k, v] of Object.entries(settlement.drops)) {
      totalDrops[k] = (totalDrops[k] || 0) + v;
    }

    results.push({ round: i + 1, winner, enemy, settlement, isRareEncounter });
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
    finalPet: currentPet,
    finalResources: currentResources,
  };
}
