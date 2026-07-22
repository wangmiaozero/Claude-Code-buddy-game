/**
 * 编队战斗结算
 */

import {
  BATTLE_STAMINA_COST,
  ELITE_STAMINA_COST,
  BOSS_STAMINA_COST,
  MOOD,
  CHAIN_BONUS_MAX,
} from '../config/game.config.js';
import { ResourceService } from './ResourceService.js';
import { addExpForPet } from '../core/experience.js';
import { randInt, chance } from '../utils/random.js';
import { getEquipmentRewardBonuses } from '../logic/EquipManager.js';
import { calcBonds } from './BondService.js';
import { buildPetExpFractions } from './petExpShare.js';
import { rollDropTable } from './BattleSettlement.js';

function getStaminaCost(battleType) {
  return battleType === 'elite' ? ELITE_STAMINA_COST : BATTLE_STAMINA_COST;
}

function addDrops(total, drops = {}) {
  for (const [key, value] of Object.entries(drops)) {
    total[key] = (total[key] || 0) + value;
  }
}

function rollCommonDrops(drops, battleType, enemyCount) {
  const attempts = Math.max(1, enemyCount);
  const foodChance = battleType === 'training' ? 0.04 : 0.08;
  const ticketChance = battleType === 'training' ? 0.02 : 0.04;
  const potionChance = battleType === 'elite' ? 0.08 : 0.02;

  for (let i = 0; i < attempts; i++) {
    if (chance(foodChance)) drops.food = (drops.food || 0) + 1;
    if (chance(ticketChance)) drops.trainingTickets = (drops.trainingTickets || 0) + 1;
    if (chance(potionChance)) drops.potions = (drops.potions || 0) + 1;
  }
}

function resolveMoodAfterWin(mood) {
  if (mood === MOOD.SAD) return MOOD.CALM;
  if (mood === MOOD.CALM) return MOOD.HAPPY;
  return mood;
}

function resolveMoodAfterLose(mood) {
  if (mood === MOOD.EXCITED || mood === MOOD.HAPPY) return MOOD.CALM;
  return MOOD.TIRED;
}

function buildPetResult(pet, baseExpForPet, winner, opts) {
  const { inventory = null, bondExpBonus = 0 } = opts;
  const { expBonus: equipExpBonus } = inventory
    ? getEquipmentRewardBonuses(pet, inventory)
    : { expBonus: 0 };
  const expTalent = pet.talents?.find(t => t.id === 'exp_bonus')?.value || 0;
  const expGained = winner === 'player'
    ? Math.floor(baseExpForPet * (1 + equipExpBonus + bondExpBonus + expTalent))
    : 0;
  const { newTotalExp, leveledUp, newLevel } = addExpForPet(pet, expGained);

  const chainWinDelta = (winner === 'player' && opts.isChain) ? 1 : 0;

  const updatedPet = {
    ...pet,
    totalExp: newTotalExp,
    level: newLevel,
    intimacy: Math.max(0, (pet.intimacy || 0) + (winner === 'player' ? randInt(1, 3) : 0)),
    loyalty: Math.max(0, Math.min(300, (pet.loyalty || 100) + (winner === 'player' ? 1 : -1))),
    battleCount: (pet.battleCount || 0) + 1,
    chainWins: (pet.chainWins || 0) + chainWinDelta,
    mood: winner === 'player' ? resolveMoodAfterWin(pet.mood) : resolveMoodAfterLose(pet.mood),
  };

  return { petId: pet.id, expGained, leveledUp, newLevel, updatedPet };
}

export function settleTeamBattle(teamPets, resources, enemies, winner, battleType, opts = {}) {
  const staminaCost = opts.staminaCostOverride ?? getStaminaCost(battleType);
  const newResources = ResourceService.deduct(resources, { stamina: staminaCost });
  const bondScope = opts.teamBondPets || opts.allPets;
  const { totalBonus: bondBonus } = bondScope ? calcBonds(bondScope) : { totalBonus: {} };
  const leaderPet = teamPets[0];
  const { goldBonus: leaderGoldBonus } = leaderPet && opts.inventory
    ? getEquipmentRewardBonuses(leaderPet, opts.inventory)
    : { goldBonus: 0 };
  const bondGoldBonus = bondBonus.gold_bonus || 0;
  const bondExpBonus = bondBonus.exp_bonus || 0;

  const drops = {};
  let totalExpGained = 0;

  if (winner === 'player') {
    for (const enemy of enemies) {
      const [minExp, maxExp] = enemy.expReward || [0, 0];
      const [minGold, maxGold] = enemy.goldReward || [0, 0];
      totalExpGained += randInt(minExp, maxExp);
      drops.gold = (drops.gold || 0) + randInt(minGold, maxGold);
      if (enemy.dropTable) addDrops(drops, (opts.rollDropTable || rollDropTable)(enemy.dropTable));
    }

    const chainBonus = Math.min(opts.chainBonus || 0, CHAIN_BONUS_MAX);
    if (chainBonus > 0) {
      totalExpGained = Math.floor(totalExpGained * (1 + chainBonus));
      drops.gold = Math.floor((drops.gold || 0) * (1 + chainBonus));
    }

    if (leaderGoldBonus + bondGoldBonus > 0 && drops.gold) {
      drops.gold = Math.floor(drops.gold * (1 + leaderGoldBonus + bondGoldBonus));
    }

    rollCommonDrops(drops, battleType, enemies.length);

    const expMult = Math.max(1, opts.expMultiplier || 1);
    if (expMult > 1) {
      totalExpGained = Math.floor(totalExpGained * expMult);
    }
  }

  const fractions = buildPetExpFractions(teamPets, opts.participation || {}, opts.benchIds, {
    leaderId: opts.expLeaderId ?? teamPets[0]?.id,
    substituteMult: opts.substituteMult,
  });
  const petResults = teamPets.map((pet, i) => {
    const baseExpForPet = winner === 'player'
      ? Math.floor(totalExpGained * fractions[i])
      : 0;
    return buildPetResult(pet, baseExpForPet, winner, {
      inventory: opts.inventory,
      bondExpBonus,
      isChain: opts.isChain,
    });
  });

  const updatedPetMap = new Map(petResults.map(item => [item.petId, item.updatedPet]));

  return {
    expGained: totalExpGained,
    baseExpShare: teamPets.length > 0 ? Math.floor(totalExpGained / teamPets.length) : 0,
    drops,
    petResults,
    updatedPets: opts.allPets.map(pet => updatedPetMap.get(pet.id) || pet),
    newResources: ResourceService.add(newResources, drops),
  };
}

function buildBossPetResult(pet, baseExpForPet, winner, opts) {
  const { inventory = null, bondExpBonus = 0, isLevelBoss = false, leaderId = null } = opts;
  const { expBonus: equipExpBonus } = inventory
    ? getEquipmentRewardBonuses(pet, inventory)
    : { expBonus: 0 };
  const expTalent = pet.talents?.find(t => t.id === 'exp_bonus')?.value || 0;
  const expGained = winner === 'player'
    ? Math.floor(baseExpForPet * (1 + equipExpBonus + bondExpBonus + expTalent))
    : 0;
  const { newTotalExp, leveledUp, newLevel } = addExpForPet(pet, expGained);

  let intimacyChange = 0;
  let loyaltyChange = 0;
  let moodChange = null;
  if (winner === 'player') {
    intimacyChange = randInt(3, 8);
    loyaltyChange = 3;
    moodChange = MOOD.EXCITED;
  } else {
    intimacyChange = 1;
    loyaltyChange = -1;
    moodChange = MOOD.TIRED;
  }

  const updatedPet = {
    ...pet,
    totalExp: newTotalExp,
    level: newLevel,
    intimacy: Math.max(0, (pet.intimacy || 0) + intimacyChange),
    loyalty: Math.max(0, Math.min(300, (pet.loyalty || 100) + loyaltyChange)),
    battleCount: (pet.battleCount || 0) + 1,
    levelBossWins: (pet.levelBossWins || 0) + (winner === 'player' && isLevelBoss && pet.id === leaderId ? 1 : 0),
    mood: moodChange || pet.mood,
  };

  return { petId: pet.id, expGained, leveledUp, newLevel, updatedPet };
}

/**
 * 编队 Boss 结算（单次掉落池，经验按参战比例分配）
 */
export function settleTeamBossBattle(teamPets, resources, boss, winner, opts = {}) {
  const staminaCost = opts.staminaCostOverride ?? BOSS_STAMINA_COST;
  const newResources = ResourceService.deduct(resources, { stamina: staminaCost });
  const bondScope = opts.teamBondPets || opts.allPets;
  const { totalBonus: bondBonus } = bondScope ? calcBonds(bondScope) : { totalBonus: {} };
  const leaderPet = teamPets[0];
  const { expBonus: equipExpBonus, goldBonus: equipGoldBonus } = leaderPet && opts.inventory
    ? getEquipmentRewardBonuses(leaderPet, opts.inventory)
    : { expBonus: 0, goldBonus: 0 };
  const expBonus = equipExpBonus + (bondBonus.exp_bonus || 0);
  const goldBonus = equipGoldBonus + (bondBonus.gold_bonus || 0);

  let expGained = 0;
  let drops = {};

  if (winner === 'player') {
    const [minExp, maxExp] = boss.expReward;
    const [minGold, maxGold] = boss.goldReward;
    expGained = randInt(minExp, maxExp);
    drops.gold = randInt(minGold, maxGold);
    if (expBonus > 0) expGained = Math.floor(expGained * (1 + expBonus));
    if (goldBonus > 0) drops.gold = Math.floor((drops.gold || 0) * (1 + goldBonus));
    drops = { ...drops, ...rollDropTable(boss.dropTable) };
  }

  const fractions = buildPetExpFractions(teamPets, opts.participation || {}, opts.benchIds, {
    leaderId: opts.expLeaderId ?? teamPets[0]?.id,
    substituteMult: opts.substituteMult,
  });
  const petResults = teamPets.map((pet, i) => {
    const base = winner === 'player' ? Math.floor(expGained * fractions[i]) : 0;
    return buildBossPetResult(pet, base, winner, {
      inventory: opts.inventory,
      bondExpBonus: 0,
      isLevelBoss: opts.isLevelBoss,
      leaderId: teamPets[0]?.id,
    });
  });

  const updatedPetMap = new Map(petResults.map(item => [item.petId, item.updatedPet]));

  return {
    expGained,
    drops,
    petResults,
    updatedPets: opts.allPets.map(pet => updatedPetMap.get(pet.id) || pet),
    newResources: ResourceService.add(newResources, drops),
  };
}
