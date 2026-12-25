/**
 * 连续战斗处理
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { BattleService } from '../../services/BattleService.js';
import { DailyService } from '../../services/DailyService.js';
import { printSuccess, printError, printLevelUp, printDivider } from '../display.js';
import { ELITE_STAMINA_COST, BATTLE_STAMINA_COST } from '../../config/game.config.js';
import { calcLevelFromExpForPet } from '../../core/experience.js';
import { recordMonsterEncounter } from '../../services/CollectionService.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, mainMenuChoice, withPromptSaveContext, persistPromptSaveContext } from '../menuUtils.js';
import { printDropsSummary } from './bossMenu.js';
import { createTurnRenderer, pressEnterToContinue } from './battleMenuUtils.js';
import {
  addPlayerExp,
  calcPlayerBattleExp,
  formatAdventurerExpLine,
  formatAdventurerLevelUpLine,
} from '../../services/PlayerProgressionService.js';
import { getTeamPets } from '../../services/TeamService.js';
import { runChainTeamBattle } from '../../services/ChainTeamBattleService.js';
import { printWarpVictoryVoices } from './battleVoiceUtils.js';
import { t } from '../../i18n/index.js';

export async function handleChainBattle(saveData, pet, level) {
  let stagedSaveData = saveData;
  return withPromptSaveContext(() => stagedSaveData, async () => {
    const teamPets = getTeamPets(saveData.team, saveData.pets);
    const useTeam = teamPets.length > 1;

    console.log(chalk.bold.cyan(t('chain.title')));
    console.log(chalk.gray(useTeam ? t('chain.hintMulti') : t('chain.hintSolo')));
    printDivider();

    const { chainType } = await inquirer.prompt([{
      type: 'list', name: 'chainType', message: t('chain.pickType'),
      choices: [
        { name: t('chain.wild'), value: 'wild' },
        { name: t('chain.elite'), value: 'elite' },
        mainMenuChoice(),
      ],
    }]);
    if (isMainMenuSignal(chainType)) return MAIN_MENU_SIGNAL;

    const { chainMode } = await inquirer.prompt([{
      type: 'list', name: 'chainMode', message: t('chain.pickRounds'),
      choices: [
        { name: t('chain.n3'), value: 3 }, { name: t('chain.n5'), value: 5 }, { name: t('chain.n10'), value: 10 },
        { name: t('chain.untilStamina'), value: 'stamina' }, { name: t('chain.untilDeath'), value: 'death' },
        mainMenuChoice(),
      ],
    }]);
    if (isMainMenuSignal(chainMode)) return MAIN_MENU_SIGNAL;

    const staminaCost = chainType === 'elite' ? ELITE_STAMINA_COST : BATTLE_STAMINA_COST;
    const stamina = saveData.player.resources.stamina || 0;
    const maxPossible = Math.floor(stamina / staminaCost);

    if (maxPossible === 0) {
      printError(t('chain.staShort', { n: staminaCost }));
      await pressEnterToContinue();
      return saveData;
    }

    const count = typeof chainMode === 'number' ? Math.min(chainMode, maxPossible) : chainMode;
    const renderTurn = createTurnRenderer();
    console.log(chalk.gray(t('chain.startMax', { n: maxPossible })));

    const chainOpts = { inventory: saveData.inventory, allPets: saveData.pets, teamBondPets: teamPets };

    let runningExp = 0;
    let taskAnnounced = false;
    const checkpoint = async (enemies, winner, settlement) => {
      runningExp += settlement.expGained;
      const progression = addPlayerExp(saveData.player.playerTotalExp || 0, calcPlayerBattleExp(runningExp));
      const petMap = new Map((settlement.updatedPets || [settlement.updatedPet]).map(p => [p.id, p]));
      const { updatedDaily, taskCompleted } = DailyService.recordBattle(stagedSaveData.daily);
      if (taskCompleted && !taskAnnounced) {
        taskAnnounced = true;
        printSuccess(t('battle.dailyTaskShort'));
      }
      const monsterDex = enemies.reduce(
        (dex, enemy) => recordMonsterEncounter(dex, enemy, winner === 'player'),
        stagedSaveData.monsterDex || {},
      );
      stagedSaveData = {
        ...stagedSaveData,
        pets: stagedSaveData.pets.map(p => petMap.get(p.id) || p),
        player: {
          ...stagedSaveData.player,
          resources: settlement.newResources,
          playerTotalExp: progression.newTotalExp,
          playerLevel: progression.newLevel,
        },
        daily: updatedDaily,
        monsterDex,
      };
      await persistPromptSaveContext();
    };

    const { summary, ...chainResult } = useTeam
      ? await runChainTeamBattle(teamPets, saveData.player.resources, chainType, count, {
        onRoundStart: async (roundNum, enemies, isRareEncounter) => {
          if (isRareEncounter) console.log(chalk.bold.yellow(t('battle.rare')));
          const names = enemies.map(e => `${e.name}(Lv.${e.level})`).join(' / ');
          const teamLine = teamPets.map(p => p.name).join(' / ');
          console.log(chalk.bold(t('chain.round', { n: roundNum, left: teamLine, right: names })));
        },
        onTurn: async (_roundNum, _enemy, lines) => { await renderTurn(lines); },
        onRoundEnd: async (_roundNum, _enemy, _logs, winner, _isRareEncounter, settlement, streak) => {
          await checkpoint(_enemy, winner, settlement);
          const w = t('chain.win');
          const l = t('chain.lose');
          const d = t('chain.draw');
          const resultStr = winner === 'player' ? chalk.green(w) : winner === 'enemy' ? chalk.red(l) : chalk.yellow(d);
          console.log(t('chain.outPrefix') + resultStr);
          if (winner === 'player') {
            printWarpVictoryVoices(teamPets, winner);
            console.log(t('chain.xpTeamPrefix') + chalk.yellow('+' + settlement.expGained));
            printDropsSummary(settlement.drops);
            if (streak > 0) console.log(t('chain.streakPrefix') + chalk.green(streak) + t('chain.streakSuffix'));
          } else {
            console.log(chalk.gray(t('chain.noReward')));
          }
        },
      }, chainOpts)
      : await BattleService.runChainBattle(
        pet, saveData.player.resources, chainType, count,
        {
          onRoundStart: async (roundNum, enemy, isRareEncounter) => {
            if (isRareEncounter) console.log(chalk.bold.yellow(t('battle.rare')));
            console.log(chalk.bold(t('chain.soloRound', { n: roundNum, a: pet.name, b: enemy.name, lv: enemy.level })));
          },
          onTurn: async (_roundNum, _enemy, lines) => { await renderTurn(lines); },
          onRoundEnd: async (_roundNum, _enemy, _logs, winner, _isRareEncounter, settlement, streak) => {
            await checkpoint([_enemy], winner, settlement);
            const w = t('chain.win');
            const l = t('chain.lose');
            const d = t('chain.draw');
            const resultStr = winner === 'player' ? chalk.green(w) : winner === 'enemy' ? chalk.red(l) : chalk.yellow(d);
            console.log(t('chain.outPrefix') + resultStr);
            if (winner === 'player') {
              printWarpVictoryVoices([pet], winner);
              console.log(t('chain.xpSoloPrefix') + chalk.yellow('+' + settlement.expGained));
              printDropsSummary(settlement.drops);
              if (streak > 0) console.log(t('chain.streakPrefix') + chalk.green(streak) + t('chain.streakSuffix'));
            } else {
              console.log(chalk.gray(t('chain.noReward')));
            }
          },
        },
        chainOpts,
      );

    console.log(chalk.bold.cyan(t('chain.settle')));
    console.log(t('chain.donePre') + chalk.white(String(summary.total)) + t('chain.roundUnit'));
    console.log(
      t('chain.winsW') + chalk.green(String(summary.wins)) + t('chain.roundUnit')
        + t('chain.winsL') + chalk.red(String(summary.losses)) + t('chain.roundUnit'),
    );
    console.log(t('chain.totalExpPre') + chalk.yellow('+' + String(summary.totalExp)));
    printDropsSummary(summary.totalDrops);

    if (useTeam) {
      for (const p of teamPets) {
        const before = calcLevelFromExpForPet(p).level;
        const after = calcLevelFromExpForPet(chainResult.finalTeamPets.find(x => x.id === p.id) || p).level;
        if (after > before) printLevelUp(p.name, before, after);
      }
    } else {
      const { level: newLevel } = calcLevelFromExpForPet(chainResult.finalPet);
      if (newLevel > level) printLevelUp(pet.name, level, newLevel);
    }

    const playerExpGained = calcPlayerBattleExp(summary.totalExp);
    const playerExpResult = addPlayerExp(saveData.player.playerTotalExp || 0, playerExpGained);
    if (playerExpGained > 0) {
      console.log(chalk.gray(formatAdventurerExpLine(playerExpGained)));
    }
    if (playerExpResult.leveledUp) {
      console.log(chalk.yellow.bold(formatAdventurerLevelUpLine(
        saveData.player, saveData.pets, playerExpResult.oldLevel, playerExpResult.newLevel,
      )));
    }

    await pressEnterToContinue();
    return stagedSaveData;
  });
}
