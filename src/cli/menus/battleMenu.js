/**
 * 战斗菜单主入口
 * 子模块：battleMenuUtils / battleMenuChain
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { BattleService } from '../../services/BattleService.js';
import { DailyService } from '../../services/DailyService.js';
import { printSuccess, printError, printLevelUp, printDivider } from '../display.js';
import { MAX_STAMINA, BATTLE_STAMINA_COST, ELITE_STAMINA_COST, BOSS_STAMINA_COST } from '../../config/game.config.js';
import { BossService } from '../../services/BossService.js';
import { calcLevelFromExpForPet } from '../../core/experience.js';
import { handleDailyBoss, handleWeeklyBoss, handleLevelBoss, showChallengeStatus, printBattleOutcome, printDropsSummary } from './bossMenu.js';
import { showDungeonMenu } from './dungeonMenu.js';
import { recordMonsterEncounter } from '../../services/CollectionService.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, bubbleMainMenu, promptActionMenu, withPromptSaveContext } from '../menuUtils.js';
import { printBattleHeader, printSettlement, createTurnRenderer, pressEnterToContinue, promptBattleTechniqueOptional } from './battleMenuUtils.js';
import { printTeamBattleBoard, printTeamSettlementBoard } from '../battlePresentation/battleBoardPreview.js';
import { handleChainBattle } from './battleMenuChain.js';
import { printTeamCompact } from './teamMenu.js';
import { getTeamPets } from '../../services/TeamService.js';
import { printWarpVictoryVoices } from './battleVoiceUtils.js';
import {
  addPlayerExp,
  calcPlayerBattleExp,
  formatAdventurerExpLine,
  formatAdventurerLevelUpLine,
} from '../../services/PlayerProgressionService.js';
import { startTeamBattle, runTeamBattle } from '../../services/TeamBattleService.js';
import { t } from '../../i18n/index.js';
import { settleTeamBattle } from '../../services/TeamBattleSettlement.js';
import { snapshotParticipation } from '../../services/teamBattleCarry.js';
import { getDisplayUnitName } from '../../i18n/displayUnits.js';

export async function showBattleMenu(saveData) {
  return withPromptSaveContext(() => saveData, async () => {
    const pet = saveData.pets.find(p => p.id === saveData.activePetId);
    if (!pet) return saveData;

    const { level } = calcLevelFromExpForPet(pet);
    const stamina = saveData.player.resources.stamina || 0;
    const bossRecord = saveData.bossRecord || {
      dailyBoss: { lastChallengeTime: 0, currentBossId: null, periodStart: 0 },
      weeklyBoss: { lastChallengeTime: 0, currentBossId: null, periodStart: 0 },
      levelBossClears: {},
    };

    const dailyBossReady = BossService.canChallengeDailyBoss(bossRecord);
    const weeklyBossReady = BossService.canChallengeWeeklyBoss(bossRecord);
    const rdy = t('boss.tag.ready');
    const dailyBossTag = dailyBossReady ? chalk.bgGreen.black(rdy) : chalk.gray(` ${BossService.formatCooldown(BossService.dailyBossCooldownRemaining(bossRecord))}`);
    const weeklyBossTag = weeklyBossReady ? chalk.bgMagenta.black(rdy) : chalk.gray(` ${BossService.formatCooldown(BossService.weeklyBossCooldownRemaining(bossRecord))}`);
    const stLabel = t('res.stamina');

    console.log(chalk.bold.cyan(`\n${t('title.battle')}`));
    console.log(chalk.gray(t('battleMenu.staminaLine', {
      name: getDisplayUnitName(pet), lv: level, st: stLabel, cur: stamina, max: MAX_STAMINA,
    })));
    printTeamCompact(saveData);
    printDivider();

    const battleType = await promptActionMenu(t('battleMenu.promptType'), [
      { name: `${t('battleMenu.wild')}     ${chalk.gray(t('battleMenu.wildSub', { sta: BATTLE_STAMINA_COST }))}`, value: 'wild' },
      { name: `${t('battleMenu.training')}     ${chalk.gray(t('battleMenu.trainingSub', { sta: BATTLE_STAMINA_COST }))}`, value: 'training' },
      { name: `${t('battleMenu.elite')}     ${chalk.gray(t('battleMenu.eliteSub', { sta: ELITE_STAMINA_COST }))}`, value: 'elite' },
      { name: `${t('battleMenu.dungeon')}     ${chalk.gray(t('battleMenu.dungeonSub'))}`, value: 'dungeon' },
      { name: `${t('battleMenu.chain')}     ${chalk.gray(t('battleMenu.chainSub'))}`, value: 'chain' },
      new inquirer.Separator(chalk.gray(t('battleMenu.sepBoss'))),
      { name: `${t('battleMenu.dailyBoss')}     ${dailyBossTag}  ${chalk.gray(t('battleMenu.dailyStamina', { sta: BOSS_STAMINA_COST }))}`, value: 'daily_boss' },
      { name: `${t('battleMenu.weeklyBoss')}     ${weeklyBossTag}  ${chalk.gray(t('battleMenu.dailyStamina', { sta: BOSS_STAMINA_COST }))}`, value: 'weekly_boss' },
      { name: `${t('battleMenu.levelBoss')}     ${chalk.gray(t('battleMenu.bossTokenCost'))}`, value: 'level_boss' },
      { name: t('battleMenu.challenge'), value: 'status' },
    ]);

    if (isMainMenuSignal(battleType)) return MAIN_MENU_SIGNAL;
    if (battleType === 'back') return saveData;

    const dispatch = {
      status:      async () => { const n = await showChallengeStatus(saveData, pet, level, bossRecord); return isMainMenuSignal(n) ? bubbleMainMenu(n, saveData) : n; },
      chain:       async () => { const n = await handleChainBattle(saveData, pet, level); return isMainMenuSignal(n) ? bubbleMainMenu(n, saveData) : n; },
      dungeon:     async () => { const n = await showDungeonMenu(saveData, pet, createTurnRenderer); return isMainMenuSignal(n) ? bubbleMainMenu(n, saveData) : n; },
      daily_boss:  async () => { const n = await handleDailyBoss(saveData, pet, level, bossRecord, createTurnRenderer); return isMainMenuSignal(n) ? bubbleMainMenu(n, saveData) : n; },
      weekly_boss: async () => { const n = await handleWeeklyBoss(saveData, pet, level, bossRecord, createTurnRenderer); return isMainMenuSignal(n) ? bubbleMainMenu(n, saveData) : n; },
      level_boss:  async () => { const n = await handleLevelBoss(saveData, pet, level, bossRecord, createTurnRenderer); return isMainMenuSignal(n) ? bubbleMainMenu(n, saveData) : n; },
    };

    if (dispatch[battleType]) {
      saveData = await dispatch[battleType]();
    } else {
      saveData = await handleSingleBattle(saveData, pet, level, battleType);
    }

    if (isMainMenuSignal(saveData)) return saveData;
    return showBattleMenu(saveData);
  });
}

async function handleSingleBattle(saveData, pet, level, battleType) {
  let stagedSaveData = saveData;
  return withPromptSaveContext(() => stagedSaveData, async () => {
    const teamPets = getTeamPets(saveData.team, saveData.pets);
    if (teamPets.length > 1) {
      return handleTeamBattle(stagedSaveData, teamPets, battleType);
    }

    const techniquePick = await promptBattleTechniqueOptional();
    if (isMainMenuSignal(techniquePick)) return MAIN_MENU_SIGNAL;

    const startResult = BattleService.startBattle(pet, saveData.player.resources, battleType, {
      inventory: saveData.inventory,
      allPets: saveData.pets,
      teamBondPets: getTeamPets(saveData.team, saveData.pets),
      techniqueId: techniquePick,
    });

    if (!startResult.success) {
      printError(startResult.message);
      await pressEnterToContinue();
      return stagedSaveData;
    }

    const { enemy, playerCombatant, enemyCombatant, isRareEncounter, startLogs = [] } = startResult;
    if (isRareEncounter) console.log(chalk.bold.yellow(t('battle.rare')));

    printBattleHeader(pet, level, enemy);
    console.log(chalk.gray(t('battle.start')));

    const renderTurn = createTurnRenderer();
    if (startLogs.length > 0) await renderTurn(startLogs);
    const battleResult = await BattleService.runBattle(playerCombatant, enemyCombatant, renderTurn, startResult.battleCtx);

    printBattleOutcome(battleResult.winner);
    printWarpVictoryVoices([pet], battleResult.winner);

    const settlement = BattleService.settleBattle(pet, saveData.player.resources, enemy, battleResult.winner, battleType, {
      isRareEncounter, inventory: saveData.inventory, allPets: saveData.pets,
    });

    printSettlement(settlement, printDropsSummary);
    if (settlement.leveledUp) printLevelUp(getDisplayUnitName(pet), settlement.newLevel - 1, settlement.newLevel);

    const { updatedDaily, taskCompleted } = DailyService.recordBattle(saveData.daily);
    if (taskCompleted) printSuccess(t('battle.dailyTask'));

    // 开拓者经验结算
    const playerExpGained = calcPlayerBattleExp(settlement.expGained);
    const playerExpResult = addPlayerExp(saveData.player.playerTotalExp || 0, playerExpGained);
    if (playerExpGained > 0) {
      console.log(chalk.gray(formatAdventurerExpLine(playerExpGained)));
    }
    if (playerExpResult.leveledUp) {
      console.log(chalk.yellow.bold(formatAdventurerLevelUpLine(
        saveData.player, saveData.pets, playerExpResult.oldLevel, playerExpResult.newLevel,
      )));
    }

    stagedSaveData = {
      ...saveData,
      pets: saveData.pets.map(p => p.id === pet.id ? settlement.updatedPet : p),
      player: {
        ...saveData.player,
        resources: settlement.newResources,
        playerTotalExp: playerExpResult.newTotalExp,
        playerLevel: playerExpResult.newLevel,
      },
      daily: updatedDaily,
      monsterDex: recordMonsterEncounter(saveData.monsterDex || {}, enemy, battleResult.winner === 'player'),
      _lastBattleResult: battleResult.winner === 'player' ? 'win' : 'lose',
    };

    await pressEnterToContinue();
    return stagedSaveData;
  });
}

async function handleTeamBattle(saveData, teamPets, battleType) {
  let stagedSaveData = saveData;
  return withPromptSaveContext(() => stagedSaveData, async () => {
    const techniquePick = await promptBattleTechniqueOptional(t('battle.tech.teamFull'));
    if (isMainMenuSignal(techniquePick)) return MAIN_MENU_SIGNAL;

    const startResult = startTeamBattle(teamPets, saveData.player.resources, battleType, {
      inventory: saveData.inventory,
      allPets: saveData.pets,
      teamBondPets: teamPets,
      techniqueId: techniquePick,
    });

    if (!startResult.success) {
      printError(startResult.message);
      await pressEnterToContinue();
      return stagedSaveData;
    }

    if (startResult.isRareEncounter) console.log(chalk.bold.yellow(t('battle.rare')));
    printTeamBattleBoard(teamPets, startResult.enemies);
    console.log(chalk.gray(t('battle.start')));

    const renderTurn = createTurnRenderer();
    if (startResult.startLogs.length > 0) await renderTurn(startResult.startLogs);
    const battleResult = await runTeamBattle(
      startResult.playerCombatants,
      startResult.enemyFrontline,
      startResult.enemyReserve,
      renderTurn,
      { battleCtx: startResult.battleCtx, teamPets },
    );

    printBattleOutcome(battleResult.winner);
    printWarpVictoryVoices(teamPets, battleResult.winner);

    const settlement = settleTeamBattle(teamPets, saveData.player.resources, startResult.enemies, battleResult.winner, battleType, {
      inventory: saveData.inventory,
      allPets: saveData.pets,
      teamBondPets: teamPets,
      rollDropTable: BattleService._rollDropTable,
      participation: snapshotParticipation(battleResult.playerCombatants),
    });

    printTeamSettlementBoard(settlement, printDropsSummary);
    for (const petResult of settlement.petResults) {
      const currentPet = saveData.pets.find(item => item.id === petResult.petId);
      if (petResult.leveledUp && currentPet) {
        printLevelUp(getDisplayUnitName(currentPet), petResult.newLevel - 1, petResult.newLevel);
      }
    }

    const { updatedDaily, taskCompleted } = DailyService.recordBattle(saveData.daily);
    if (taskCompleted) printSuccess(t('battle.dailyTask'));

    const playerExpGained = calcPlayerBattleExp(settlement.expGained);
    const playerExpResult = addPlayerExp(saveData.player.playerTotalExp || 0, playerExpGained);
    if (playerExpGained > 0) {
      console.log(chalk.gray(formatAdventurerExpLine(playerExpGained)));
    }
    if (playerExpResult.leveledUp) {
      console.log(chalk.yellow.bold(formatAdventurerLevelUpLine(
        saveData.player, saveData.pets, playerExpResult.oldLevel, playerExpResult.newLevel,
      )));
    }

    const monsterDex = startResult.enemies.reduce(
      (acc, enemy) => recordMonsterEncounter(acc, enemy, battleResult.winner === 'player'),
      saveData.monsterDex || {}
    );

    stagedSaveData = {
      ...saveData,
      pets: settlement.updatedPets,
      player: {
        ...saveData.player,
        resources: settlement.newResources,
        playerTotalExp: playerExpResult.newTotalExp,
        playerLevel: playerExpResult.newLevel,
      },
      daily: updatedDaily,
      monsterDex,
      _lastBattleResult: battleResult.winner === 'player' ? 'win' : 'lose',
    };

    await pressEnterToContinue();
    return stagedSaveData;
  });
}
