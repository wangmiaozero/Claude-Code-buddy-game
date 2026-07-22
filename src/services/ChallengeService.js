/**
 * 周期挑战服务入口
 * 子模块：challengeData / challengeUtils / challengeEnemies
 */

export { EVENT_DUNGEON_POOL } from './challengeData.js';
export {
  ensureChallengeRecords, getActiveEventInfo,
  recordDungeonChallenge, getRankingSummary,
} from './challengeUtils.js';

import { BattleService } from './BattleService.js';
import { settleBattle } from './BattleSettlement.js';
import { ResourceService } from './ResourceService.js';
import { PET_TEMPLATES } from '../config/pets.config.js';
import { createCombatant } from '../core/battle.js';
import { createBattleResourceContext } from '../core/battleResourceContext.js';
import { calcLevelFromExpForPet } from '../core/experience.js';
import { ELITE_STAMINA_COST } from '../config/game.config.js';
import { normalizeEventRewards, mergeInventoryRewards } from './challengeData.js';
import { ensureChallengeRecords, getActiveEventInfo, recordTowerWin, recordEventWin } from './challengeUtils.js';
import { buildTowerEnemy, buildEventEnemy, calcTowerExtraRewards } from './challengeEnemies.js';
import { t } from '../i18n/index.js';

export async function challengeEndlessTower(pet, resources, challengeRecords, floor, options = {}) {
  const { inventory = null, allPets = null, onTurn = null } = options;
  const normalized = ensureChallengeRecords(challengeRecords);
  const staminaCost = ELITE_STAMINA_COST + Math.floor(Math.max(0, floor - 1) / 5) * 2;

  if (!ResourceService.hasEnough(resources, { stamina: staminaCost })) {
    return { success: false, message: t('battle.svc.stamina', { n: staminaCost }) };
  }

  const { level } = calcLevelFromExpForPet(pet);
  const enemy = buildTowerEnemy(floor, level);
  const template = PET_TEMPLATES[pet.speciesId];
  const playerCombatant = createCombatant({ ...pet, template, inventory }, true, { allPets, chainRound: 1 });
  const enemyCombatant = createCombatant(enemy, false);

  if (onTurn) {
    await onTurn([
      t('challenge.battle.towerOpen', { floor }),
      t('challenge.battle.target', { name: enemy.name, lv: enemy.level }),
    ]);
  }

  const battleCtx = createBattleResourceContext();
  const battleResult = await BattleService.runBattle(playerCombatant, enemyCombatant, onTurn, battleCtx);
  const settlement = settleBattle(pet, resources, enemy, battleResult.winner, 'elite', { inventory, allPets });

  let newResources = settlement.newResources;
  if (staminaCost > ELITE_STAMINA_COST) {
    newResources = ResourceService.deduct(newResources, { stamina: staminaCost - ELITE_STAMINA_COST });
  }

  const clearedSet = new Set(normalized.tower.clearedFloors || []);
  const isFirstClear = battleResult.winner === 'player' && !clearedSet.has(floor);

  // 补发跳层首通奖励：通关 floor 时，2~floor 中所有未首通的层一次性补发
  let extraRewards = {};
  if (battleResult.winner === 'player') {
    for (let f = 2; f <= floor; f++) {
      if (!clearedSet.has(f)) {
        const floorReward = calcTowerExtraRewards(f, true);
        for (const [k, v] of Object.entries(floorReward)) {
          extraRewards[k] = (extraRewards[k] || 0) + v;
        }
      }
    }
    // 如果所有层都已首通过，只给当前层重复奖励
    if (Object.keys(extraRewards).length === 0) {
      extraRewards = calcTowerExtraRewards(floor, false);
    }
  }
  newResources = ResourceService.add(newResources, extraRewards);

  // 记录所有补发层为已首通
  let updatedRecords = normalized;
  if (battleResult.winner === 'player') {
    updatedRecords = recordTowerWin(normalized, floor);
    for (let f = 2; f <= floor; f++) {
      if (!updatedRecords.tower.clearedFloors.includes(f)) {
        updatedRecords.tower.clearedFloors.push(f);
      }
    }
  }

  return {
    success: true, floor, enemy, firstClear: isFirstClear, battleResult,
    settlement: { ...settlement, extraRewards, newResources },
    updatedChallengeRecords: updatedRecords,
  };
}

export async function challengeEventDungeon(pet, resources, challengeRecords, tier, options = {}) {
  const { inventory = null, allPets = null, onTurn = null } = options;
  const info = getActiveEventInfo(challengeRecords);
  const { challengeRecords: normalized, event, remainingClears } = info;

  if (remainingClears <= 0) {
    return { success: false, message: t('challenge.msg.eventExhausted') };
  }

  const staminaCost = ELITE_STAMINA_COST + tier * 2;
  if (!ResourceService.hasEnough(resources, { stamina: staminaCost })) {
    return { success: false, message: t('battle.svc.stamina', { n: staminaCost }) };
  }

  const { level } = calcLevelFromExpForPet(pet);
  const enemy = buildEventEnemy(event, tier, level);
  const template = PET_TEMPLATES[pet.speciesId];
  const playerCombatant = createCombatant({ ...pet, template, inventory }, true, { allPets, chainRound: 1 });
  const enemyCombatant = createCombatant(enemy, false);

  if (onTurn) {
    await onTurn([
      t('challenge.battle.eventOpen', { name: event.name, tier }),
      t('challenge.battle.targetDesc', { desc: event.description }),
    ]);
  }

  const battleCtx = createBattleResourceContext();
  const battleResult = await BattleService.runBattle(playerCombatant, enemyCombatant, onTurn, battleCtx);
  const settlement = settleBattle(pet, resources, enemy, battleResult.winner, 'elite', { inventory, allPets });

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
