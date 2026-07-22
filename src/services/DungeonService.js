/**
 * 副本服务入口
 * 子模块：dungeonConfig / dungeonRewards
 */

import { BattleService } from './BattleService.js';
import { settleBattle } from './BattleSettlement.js';
import { ResourceService } from './ResourceService.js';
import { PET_TEMPLATES } from '../config/pets.config.js';
import { ELITE_STAMINA_COST } from '../config/game.config.js';
import { createCombatant } from '../core/battle.js';
import { calcLevelFromExpForPet } from '../core/experience.js';
import { DUNGEON_TIERS, DUNGEON_CONFIGS } from './dungeonConfig.js';
import { buildDungeonEnemy, rollDungeonRewards, createEmptyDungeonRewards, mergeInventoryRewards } from './dungeonRewards.js';
import { runTeamBattle } from './TeamBattleService.js';
import { createBattleResourceContext } from '../core/battleResourceContext.js';
import { applyBattleTechnique } from '../core/battleTechnique.js';
import { settleTeamBattle } from './TeamBattleSettlement.js';
import { snapshotParticipation } from './teamBattleCarry.js';

export { DUNGEON_TIERS, DUNGEON_CONFIGS };

export class DungeonService {
  static startDungeonBattle(pet, resources, dungeonId, tier = 1, options = {}) {
    const { inventory = null, allPets = null } = options;
    const dungeon = DUNGEON_CONFIGS[dungeonId];
    if (!dungeon) return { success: false, message: '未知副本' };

    const tierCfg = DUNGEON_TIERS[tier] || DUNGEON_TIERS[1];
    const totalStamina = dungeon.staminaCost + tierCfg.staminaExtra;

    if (!ResourceService.hasEnough(resources, { stamina: totalStamina })) {
      return { success: false, message: `体力不足！需要 ${totalStamina} 点体力` };
    }

    const { level } = calcLevelFromExpForPet(pet);
    const enemy = buildDungeonEnemy(dungeon, level, tierCfg);
    const template = PET_TEMPLATES[pet.speciesId];
    const playerCombatant = createCombatant({ ...pet, template, inventory }, true, { allPets, chainRound: 1 });
    const enemyCombatant = createCombatant(enemy, false);

    const startLogs = [];
    const battleCtx = createBattleResourceContext(options.battleContextOverrides);
    if (options.techniqueId) {
      applyBattleTechnique([playerCombatant], [enemyCombatant], options.techniqueId, battleCtx, startLogs);
    }

    return { success: true, dungeon, tier, tierCfg, totalStamina, enemy, playerCombatant, enemyCombatant, battleCtx, startLogs };
  }

  static async challengeDungeon(pet, resources, dungeonId, tier = 1, options = {}) {
    const { inventory = null, allPets = null, onTurn = null } = options;
    const startResult = DungeonService.startDungeonBattle(pet, resources, dungeonId, tier, { inventory, allPets });
    if (!startResult.success) return startResult;

    const { dungeon, tierCfg, totalStamina, enemy, playerCombatant, enemyCombatant, battleCtx, startLogs = [] } = startResult;
    if (startLogs.length > 0 && onTurn) await onTurn(startLogs);
    const battleResult = await BattleService.runBattle(playerCombatant, enemyCombatant, onTurn, battleCtx);
    const extraRewards = battleResult.winner === 'player'
      ? rollDungeonRewards(dungeonId, enemy.level, tier)
      : createEmptyDungeonRewards();
    const settlement = settleBattle(pet, resources, enemy, battleResult.winner, 'elite', {
      inventory, allPets, expMultiplier: extraRewards.expMultiplier || 1,
    });

    let newResources = settlement.newResources;
    if (totalStamina > ELITE_STAMINA_COST) {
      newResources = ResourceService.deduct(newResources, { stamina: totalStamina - ELITE_STAMINA_COST });
    }
    newResources = ResourceService.add(newResources, extraRewards.resources);

    return {
      success: true, dungeon, tier, enemy, battleResult,
      settlement: { ...settlement, extraRewards, newResources },
      newInventory: mergeInventoryRewards(inventory, extraRewards),
    };
  }

  static startTeamDungeonBattle(teamPets, resources, dungeonId, tier = 1, options = {}) {
    const { inventory = null, allPets = null } = options;
    const dungeon = DUNGEON_CONFIGS[dungeonId];
    if (!dungeon) return { success: false, message: '未知副本' };

    const tierCfg = DUNGEON_TIERS[tier] || DUNGEON_TIERS[1];
    const totalStamina = dungeon.staminaCost + tierCfg.staminaExtra;

    if (!ResourceService.hasEnough(resources, { stamina: totalStamina })) {
      return { success: false, message: `体力不足！需要 ${totalStamina} 点体力` };
    }

    const refLevel = Math.max(...teamPets.map(p => calcLevelFromExpForPet(p).level), 1);
    const enemy = buildDungeonEnemy(dungeon, refLevel, tierCfg);
    const playerCombatants = teamPets.map(pet => {
      const template = PET_TEMPLATES[pet.speciesId];
      const c = createCombatant({ ...pet, template, inventory }, true, {
        allPets, teamBondPets: options.teamBondPets ?? teamPets, chainRound: 1,
      });
      c.entityId = pet.id;
      return c;
    });
    const enemyCombatant = createCombatant(enemy, false);
    enemyCombatant.entityId = enemy.id;

    const startLogs = [];
    const battleCtx = createBattleResourceContext(options.battleContextOverrides);
    battleCtx.teamPets = teamPets;
    if (options.techniqueId) {
      applyBattleTechnique(playerCombatants, [enemyCombatant], options.techniqueId, battleCtx, startLogs);
    }

    return {
      success: true, dungeon, tier, tierCfg, totalStamina, enemy,
      playerCombatants,
      enemyFrontline: [enemyCombatant],
      enemyReserve: [],
      battleCtx,
      startLogs,
    };
  }

  static async challengeDungeonTeam(teamPets, resources, dungeonId, tier = 1, options = {}) {
    const { inventory = null, allPets = null, onTurn = null, teamBondPets = null } = options;
    const startResult = DungeonService.startTeamDungeonBattle(teamPets, resources, dungeonId, tier, {
      inventory, allPets, teamBondPets: teamBondPets ?? teamPets,
    });
    if (!startResult.success) return startResult;

    const { dungeon, tierCfg, totalStamina, enemy, playerCombatants, enemyFrontline, enemyReserve, battleCtx, startLogs = [] } = startResult;
    if (startLogs.length > 0 && onTurn) await onTurn(startLogs);
    const battleResult = await runTeamBattle(playerCombatants, enemyFrontline, enemyReserve, onTurn, { battleCtx, teamPets });
    const extraRewards = battleResult.winner === 'player'
      ? rollDungeonRewards(dungeonId, enemy.level, tier)
      : createEmptyDungeonRewards();
    const settlement = settleTeamBattle(teamPets, resources, [enemy], battleResult.winner, 'elite', {
      inventory, allPets, teamBondPets: teamBondPets ?? teamPets,
      rollDropTable: BattleService._rollDropTable,
      expMultiplier: extraRewards.expMultiplier || 1,
      participation: snapshotParticipation(battleResult.playerCombatants),
    });

    let newResources = settlement.newResources;
    if (totalStamina > ELITE_STAMINA_COST) {
      newResources = ResourceService.deduct(newResources, { stamina: totalStamina - ELITE_STAMINA_COST });
    }
    newResources = ResourceService.add(newResources, extraRewards.resources);

    return {
      success: true, dungeon, tier, enemy, battleResult,
      settlement: { ...settlement, extraRewards, newResources },
      newInventory: mergeInventoryRewards(inventory, extraRewards),
    };
  }
}
