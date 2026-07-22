/**
 * 无限塔 / 事件副本 — 编队出战
 */

import { BattleService } from './BattleService.js';
import { ResourceService } from './ResourceService.js';
import { PET_TEMPLATES } from '../config/pets.config.js';
import { createCombatant } from '../core/battle.js';
import { calcLevelFromExpForPet } from '../core/experience.js';
import { ELITE_STAMINA_COST } from '../config/game.config.js';
import { normalizeEventRewards, mergeInventoryRewards } from './challengeData.js';
import { ensureChallengeRecords, getActiveEventInfo, recordTowerWin, recordEventWin } from './challengeUtils.js';
import { buildTowerEnemy, buildEventEnemy, calcTowerExtraRewards } from './challengeEnemies.js';
import { runTeamBattle } from './TeamBattleService.js';
import { createBattleResourceContext } from '../core/battleResourceContext.js';
import { settleTeamBattle } from './TeamBattleSettlement.js';
import { snapshotParticipation } from './teamBattleCarry.js';
import { t } from '../i18n/index.js';

export async function challengeEndlessTowerTeam(teamPets, resources, challengeRecords, floor, options = {}) {
  const { inventory = null, allPets = null, onTurn = null, teamBondPets = null } = options;
  const normalized = ensureChallengeRecords(challengeRecords);
  const staminaCost = ELITE_STAMINA_COST + Math.floor(Math.max(0, floor - 1) / 5) * 2;

  if (!ResourceService.hasEnough(resources, { stamina: staminaCost })) {
    return { success: false, message: t('battle.svc.stamina', { n: staminaCost }) };
  }

  const refLevel = Math.max(...teamPets.map(p => calcLevelFromExpForPet(p).level), 1);
  const enemy = buildTowerEnemy(floor, refLevel);
  const tb = teamBondPets ?? teamPets;
  const playerCombatants = teamPets.map(pet => {
    const template = PET_TEMPLATES[pet.speciesId];
    const c = createCombatant({ ...pet, template, inventory }, true, { allPets, teamBondPets: tb, chainRound: 1 });
    c.entityId = pet.id;
    return c;
  });
  const enemyCombatant = createCombatant(enemy, false);
  enemyCombatant.entityId = enemy.id;

  if (onTurn) {
    await onTurn([
      t('challenge.battle.towerOpen', { floor }),
      t('challenge.battle.target', { name: enemy.name, lv: enemy.level }),
    ]);
  }

  const battleCtx = createBattleResourceContext();
  battleCtx.teamPets = teamPets;
  const battleResult = await runTeamBattle(playerCombatants, [enemyCombatant], [], onTurn, { battleCtx, teamPets });
  const settlement = settleTeamBattle(teamPets, resources, [enemy], battleResult.winner, 'elite', {
    inventory, allPets, teamBondPets: tb,
    rollDropTable: BattleService._rollDropTable,
    participation: snapshotParticipation(battleResult.playerCombatants),
  });

  let newResources = settlement.newResources;
  if (staminaCost > ELITE_STAMINA_COST) {
    newResources = ResourceService.deduct(newResources, { stamina: staminaCost - ELITE_STAMINA_COST });
  }

  const firstClear = battleResult.winner === 'player' && floor > (normalized.tower.highestFloor || 0);
  const extraRewards = battleResult.winner === 'player' ? calcTowerExtraRewards(floor, firstClear) : {};
  newResources = ResourceService.add(newResources, extraRewards);

  return {
    success: true, floor, enemy, firstClear, battleResult,
    settlement: { ...settlement, extraRewards, newResources },
    updatedChallengeRecords: battleResult.winner === 'player' ? recordTowerWin(normalized, floor) : normalized,
  };
}

export async function challengeEventDungeonTeam(teamPets, resources, challengeRecords, tier, options = {}) {
  const { inventory = null, allPets = null, onTurn = null, teamBondPets = null } = options;
  const info = getActiveEventInfo(challengeRecords);
  const { challengeRecords: normalized, event, remainingClears } = info;

  if (remainingClears <= 0) {
    return { success: false, message: t('challenge.msg.eventExhausted') };
  }

  const staminaCost = ELITE_STAMINA_COST + tier * 2;
  if (!ResourceService.hasEnough(resources, { stamina: staminaCost })) {
    return { success: false, message: t('battle.svc.stamina', { n: staminaCost }) };
  }

  const refLevel = Math.max(...teamPets.map(p => calcLevelFromExpForPet(p).level), 1);
  const enemy = buildEventEnemy(event, tier, refLevel);
  const tb = teamBondPets ?? teamPets;
  const playerCombatants = teamPets.map(pet => {
    const template = PET_TEMPLATES[pet.speciesId];
    const c = createCombatant({ ...pet, template, inventory }, true, { allPets, teamBondPets: tb, chainRound: 1 });
    c.entityId = pet.id;
    return c;
  });
  const enemyCombatant = createCombatant(enemy, false);
  enemyCombatant.entityId = enemy.id;

  if (onTurn) {
    await onTurn([
      t('challenge.battle.eventOpen', { name: event.name, tier }),
      t('challenge.battle.targetDesc', { desc: event.description }),
    ]);
  }

  const battleCtx = createBattleResourceContext();
  battleCtx.teamPets = teamPets;
  const battleResult = await runTeamBattle(playerCombatants, [enemyCombatant], [], onTurn, { battleCtx, teamPets });
  const settlement = settleTeamBattle(teamPets, resources, [enemy], battleResult.winner, 'elite', {
    inventory, allPets, teamBondPets: tb,
    rollDropTable: BattleService._rollDropTable,
    participation: snapshotParticipation(battleResult.playerCombatants),
  });

  let newResources = settlement.newResources;
  if (staminaCost > ELITE_STAMINA_COST) {
    newResources = ResourceService.deduct(newResources, { stamina: staminaCost - ELITE_STAMINA_COST });
  }

  const extraRewards = battleResult.winner === 'player' ? normalizeEventRewards(event.rewards(tier)) : normalizeEventRewards();
  newResources = ResourceService.add(newResources, extraRewards.resources);

  return {
    success: true, tier, event, enemy, battleResult,
    settlement: { ...settlement, extraRewards, newResources },
    newInventory: mergeInventoryRewards(inventory, extraRewards),
    updatedChallengeRecords: battleResult.winner === 'player' ? recordEventWin(normalized, tier) : normalized,
  };
}
