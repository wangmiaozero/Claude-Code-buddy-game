/**
 * 战斗结算逻辑 - 计算战斗后的经验、掉落、属性变化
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

/**
 * 结算普通/精英/稀有遭遇战斗
 */
export function settleBattle(pet, resources, enemy, winner, battleType, opts = {}) {
  const staminaCost = battleType === 'elite' ? ELITE_STAMINA_COST : BATTLE_STAMINA_COST;
  const newResources = ResourceService.deduct(resources, { stamina: staminaCost });
  const chainBonus = Math.min(opts.chainBonus || 0, CHAIN_BONUS_MAX);
  const expMultiplier = Math.max(1, opts.expMultiplier || 1);
  const isElite = battleType === 'elite';
  const isRare = opts.isRareEncounter || false;
  const { expBonus: equipExpBonus, goldBonus: equipGoldBonus } = opts.inventory
    ? getEquipmentRewardBonuses(pet, opts.inventory)
    : { expBonus: 0, goldBonus: 0 };

  // 羁绊加成（exp_bonus / gold_bonus）
  const { totalBonus: bondBonus } = opts.allPets ? calcBonds(opts.allPets) : { totalBonus: {} };
  const bondExpBonus  = bondBonus.exp_bonus  || 0;
  const bondGoldBonus = bondBonus.gold_bonus || 0;
  const expBonus  = equipExpBonus  + bondExpBonus;
  const goldBonus = equipGoldBonus + bondGoldBonus;

  let expGained = 0;
  let drops = {};
  let intimacyChange = 0;
  let loyaltyChange = 0;
  let moodChange = null;

  if (winner === 'player') {
    const [minExp, maxExp] = enemy.expReward;
    const [minGold, maxGold] = enemy.goldReward;
    expGained = randInt(minExp, maxExp);
    drops.gold = randInt(minGold, maxGold);

    if (chainBonus > 0) {
      expGained = Math.floor(expGained * (1 + chainBonus));
      drops.gold = Math.floor(drops.gold * (1 + chainBonus));
    }

    if (expBonus > 0) {
      expGained = Math.floor(expGained * (1 + expBonus));
    }
    if (goldBonus > 0) {
      drops.gold = Math.floor((drops.gold || 0) * (1 + goldBonus));
    }

    const dropTalent = pet.talents?.find(t => t.id === 'battle_drop');
    if (dropTalent && chance(0.3)) {
      drops.food = dropTalent.value;
      if (chance(0.1)) drops.crystals = 1;
    }

    if ((isElite || isRare) && enemy.dropTable) {
      drops = { ...drops, ...rollDropTable(enemy.dropTable) };
    } else if (!isElite && !isRare) {
      if (chance(0.08)) drops.food = (drops.food || 0) + 1;
      if (chance(0.04)) drops.trainingTickets = (drops.trainingTickets || 0) + 1;
      if (chance(0.02)) drops.potions = (drops.potions || 0) + 1;
    }

    intimacyChange = randInt(1, 3);
    loyaltyChange = 1;
    moodChange = pet.mood === MOOD.SAD ? MOOD.CALM : pet.mood === MOOD.CALM ? MOOD.HAPPY : null;
  } else {
    intimacyChange = 0;
    loyaltyChange = -1;
    moodChange = pet.mood === MOOD.EXCITED ? MOOD.CALM : pet.mood === MOOD.HAPPY ? MOOD.CALM : MOOD.TIRED;
  }

  const expTalent = pet.talents?.find(t => t.id === 'exp_bonus');
  if (expTalent) expGained = Math.floor(expGained * (1 + expTalent.value));
  if (expMultiplier > 1) {
    expGained = Math.floor(expGained * expMultiplier);
  }

  const { newTotalExp, leveledUp, newLevel } = addExpForPet(pet, expGained);

  // 连战胜场累计（用于觉醒条件）
  const chainWinDelta = (winner === 'player' && opts.isChain) ? 1 : 0;

  const updatedPet = {
    ...pet,
    totalExp: newTotalExp,
    level: newLevel,
    intimacy: Math.max(0, (pet.intimacy || 0) + intimacyChange),
    loyalty: Math.max(0, Math.min(300, (pet.loyalty || 100) + loyaltyChange)),
    battleCount: (pet.battleCount || 0) + 1,
    chainWins: (pet.chainWins || 0) + chainWinDelta,
    mood: moodChange || pet.mood,
  };

  return {
    expGained,
    drops,
    leveledUp,
    newLevel,
    updatedPet,
    newResources: ResourceService.add(newResources, drops),
  };
}

/**
 * 结算 Boss 战斗
 */
export function settleBossBattle(pet, resources, boss, winner, opts = {}) {
  const newResources = ResourceService.deduct(resources, { stamina: BOSS_STAMINA_COST });
  const { expBonus: equipExpBonus, goldBonus: equipGoldBonus } = opts.inventory
    ? getEquipmentRewardBonuses(pet, opts.inventory)
    : { expBonus: 0, goldBonus: 0 };
  const { totalBonus: bondBonus } = opts.allPets ? calcBonds(opts.allPets) : { totalBonus: {} };
  const expBonus  = equipExpBonus  + (bondBonus.exp_bonus  || 0);
  const goldBonus = equipGoldBonus + (bondBonus.gold_bonus || 0);

  let expGained = 0;
  let drops = {};
  let intimacyChange = 0;
  let loyaltyChange = 0;
  let moodChange = null;

  if (winner === 'player') {
    const [minExp, maxExp] = boss.expReward;
    const [minGold, maxGold] = boss.goldReward;
    expGained = randInt(minExp, maxExp);
    drops.gold = randInt(minGold, maxGold);
    if (expBonus > 0) {
      expGained = Math.floor(expGained * (1 + expBonus));
    }
    if (goldBonus > 0) {
      drops.gold = Math.floor((drops.gold || 0) * (1 + goldBonus));
    }
    drops = { ...drops, ...rollDropTable(boss.dropTable) };
    intimacyChange = randInt(3, 8);
    loyaltyChange = 3;
    moodChange = MOOD.EXCITED;
  } else {
    intimacyChange = 1;
    loyaltyChange = -1;
    moodChange = MOOD.TIRED;
  }

  const expTalent = pet.talents?.find(t => t.id === 'exp_bonus');
  if (expTalent) expGained = Math.floor(expGained * (1 + expTalent.value));

  const { newTotalExp, leveledUp, newLevel } = addExpForPet(pet, expGained);

  const updatedPet = {
    ...pet,
    totalExp: newTotalExp,
    level: newLevel,
    intimacy: Math.max(0, (pet.intimacy || 0) + intimacyChange),
    loyalty: Math.max(0, Math.min(300, (pet.loyalty || 100) + loyaltyChange)),
    battleCount: (pet.battleCount || 0) + 1,
    // 等级Boss胜场累计（用于觉醒条件）
    levelBossWins: (pet.levelBossWins || 0) + (winner === 'player' && opts.isLevelBoss ? 1 : 0),
    mood: moodChange || pet.mood,
  };

  return { expGained, drops, leveledUp, newLevel, updatedPet, newResources: ResourceService.add(newResources, drops) };
}

/**
 * 根据 dropTable 随机掉落
 */
export function rollDropTable(dropTable) {
  if (!dropTable) return {};
  const result = {};
  for (const [key, [min, max]] of Object.entries(dropTable)) {
    const amount = randInt(min, max);
    if (amount > 0) result[key] = amount;
  }
  return result;
}
