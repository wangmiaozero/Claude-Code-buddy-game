/**
 * 副本子挑战菜单：排行榜 / 无限塔 / 特殊事件副本
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { printDivider, printError, printInfo } from '../display.js';
import { printBattleOutcome, printDropsSummary } from './bossMenu.js';
import {
  challengeEndlessTower, challengeEventDungeon,
  ensureChallengeRecords, getActiveEventInfo, getRankingSummary,
} from '../../services/ChallengeService.js';
import { challengeEndlessTowerTeam, challengeEventDungeonTeam } from '../../services/challengeTeamChallenges.js';
import { getTeamPets } from '../../services/TeamService.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, mainMenuChoice, promptActionMenu, withPromptSaveContext } from '../menuUtils.js';
import {
  pressEnterToContinue, promptFloorNumber, applyChallengeResult,
  printChallengeSettlement, printExtraInventoryPreview,
} from './dungeonUtils.js';
import { t } from '../../i18n/index.js';

export async function showRankingMenu(saveData) {
  const summary = getRankingSummary(saveData.challengeRecords);
  const eventInfo = getActiveEventInfo(summary.challengeRecords);

  console.log(chalk.bold.cyan(`\n${t('ranking.title')}`));
  console.log(chalk.gray(t('ranking.weekReset', { text: summary.nextResetText })));
  console.log(chalk.gray(t('ranking.thisWeekEvent', {
    icon: eventInfo.event.icon,
    name: eventInfo.event.name,
    c: eventInfo.remainingClears,
  })));
  printDivider();

  console.log(chalk.bold.yellow(t('ranking.weeklyLog')));
  for (const entry of summary.weeklyEntries) {
    console.log(`  · ${entry.title}：${chalk.white(entry.value)}`);
  }
  console.log(chalk.bold.magenta(`\n${t('ranking.allTime')}`));
  for (const entry of summary.allTimeEntries) {
    console.log(`  · ${entry.title}：${chalk.white(entry.value)}`);
  }
  await pressEnterToContinue();
}

export async function showEndlessTowerMenu(saveData, pet, createTurnRenderer) {
  let stagedSaveData = saveData;
  return withPromptSaveContext(() => stagedSaveData, async () => {
    pet = stagedSaveData.pets.find(item => item.id === stagedSaveData.activePetId) || pet;
    if (!pet) return stagedSaveData;
    const records = ensureChallengeRecords(saveData.challengeRecords);
    const highestFloor = records.tower.highestFloor || 0;
    const nextFloor = Math.max(1, records.tower.lastAttemptFloor || (highestFloor + 1));
    const staminaCost = 20 + Math.floor(Math.max(0, nextFloor - 1) / 5) * 2;

    console.log(chalk.bold.cyan(`\n${t('challenge.towerSub')}`));
    console.log(chalk.gray(t('challenge.towerHighest', { n: highestFloor })));
    console.log(chalk.gray(t('challenge.towerNextHint', { f: nextFloor, s: staminaCost })));
    console.log(chalk.gray(t('challenge.towerRules')));
    printDivider();

    const choices = [
      { name: `${t('challenge.towerActionNext')}${chalk.gray(t('challenge.towerFloor', { f: nextFloor }))}`, value: 'next' },
      { name: t('challenge.towerCustom'), value: 'custom' },
    ];
    if (highestFloor > 0) {
      choices.splice(1, 0, { name: `${t('challenge.towerReplay')}${chalk.gray(t('challenge.towerRange', { h: highestFloor }))}`, value: 'replay' });
    }

    const action = await promptActionMenu(t('challenge.pickAction'), choices);
    if (isMainMenuSignal(action)) return MAIN_MENU_SIGNAL;
    if (action === 'back') return stagedSaveData;

    let floor = nextFloor;
    if (action === 'replay') { floor = await promptFloorNumber(t('challenge.promptFloorReplay'), 1, highestFloor, highestFloor); if (!floor) return stagedSaveData; }
    else if (action === 'custom') { floor = await promptFloorNumber(t('challenge.promptFloor'), 1, 9999, nextFloor); if (!floor) return stagedSaveData; }

    const { confirm } = await inquirer.prompt([{ type: 'confirm', name: 'confirm', message: t('challenge.confirmTower', { f: floor }), default: true }]);
    if (!confirm) return stagedSaveData;

    const teamPets = getTeamPets(saveData.team, saveData.pets);
    const result = teamPets.length > 1
      ? await challengeEndlessTowerTeam(teamPets, saveData.player.resources, saveData.challengeRecords, floor, {
        inventory: saveData.inventory, allPets: saveData.pets, teamBondPets: teamPets, onTurn: createTurnRenderer(),
      })
      : await challengeEndlessTower(pet, saveData.player.resources, saveData.challengeRecords, floor, {
        inventory: saveData.inventory, allPets: saveData.pets, onTurn: createTurnRenderer(),
      });

    if (!result.success) { printError(result.message); await pressEnterToContinue(); return stagedSaveData; }

    printDivider();
    printBattleOutcome(result.battleResult.winner);
    printChallengeSettlement({
      title: t('challenge.settleTower', { f: result.floor }),
      settlement: result.settlement,
      extraResources: result.settlement.extraRewards,
      extraNote: result.firstClear
        ? chalk.green(t('challenge.milestoneNote'))
        : chalk.gray(t('challenge.repeatNote')),
    }, printDropsSummary);

    const { printLevelUp } = await import('../display.js');
    if (result.settlement.petResults?.length) {
      for (const pr of result.settlement.petResults) {
        if (pr.leveledUp) printLevelUp(pr.updatedPet.name, pr.newLevel - 1, pr.newLevel);
      }
    } else if (result.settlement.leveledUp) {
      printLevelUp(pet.name, result.settlement.newLevel - 1, result.settlement.newLevel);
    }

    stagedSaveData = applyChallengeResult(saveData, pet, result);
    await pressEnterToContinue();
    return stagedSaveData;
  });
}

export async function showEventDungeonMenu(saveData, pet, createTurnRenderer) {
  let stagedSaveData = saveData;
  return withPromptSaveContext(() => stagedSaveData, async () => {
    pet = stagedSaveData.pets.find(item => item.id === stagedSaveData.activePetId) || pet;
    if (!pet) return stagedSaveData;
    const info = getActiveEventInfo(saveData.challengeRecords);
    const { event, remainingClears, nextResetText } = info;

    console.log(chalk.bold.cyan(`\n${t('challenge.eventSub')}`));
    console.log(`${event.icon} ${chalk.bold(event.name)}`);
    console.log(chalk.gray(event.description));
    console.log(chalk.gray(t('challenge.eventStats', { c: remainingClears, text: nextResetText })));
    printDivider();

    if (remainingClears <= 0) {
      printInfo(t('challenge.eventExhausted'));
      await pressEnterToContinue();
      return stagedSaveData;
    }

    const tierChoices = [1, 2, 3, 4, 5].map((tier) => ({
      name: `T${tier}  ${t(`challenge.eventTier.${tier}`)}`,
      value: tier,
    }));
    tierChoices.push({ name: t('common.back'), value: 0 });

    const { tier } = await inquirer.prompt([{
      type: 'list', name: 'tier', message: t('challenge.pickEventTier'),
      choices: [...tierChoices, mainMenuChoice()],
    }]);
    if (isMainMenuSignal(tier)) return MAIN_MENU_SIGNAL;
    if (!tier) return stagedSaveData;

    const rewardsPreview = event.rewards(tier);
    console.log(chalk.gray(`\n${t('challenge.rewardPreview')}`));
    printDropsSummary(rewardsPreview.resources || rewardsPreview);
    printExtraInventoryPreview(rewardsPreview);

    const { confirm } = await inquirer.prompt([{ type: 'confirm', name: 'confirm', message: t('challenge.confirmEvent', { name: event.name, tier }), default: true }]);
    if (!confirm) return stagedSaveData;

    const teamPets = getTeamPets(saveData.team, saveData.pets);
    const result = teamPets.length > 1
      ? await challengeEventDungeonTeam(teamPets, saveData.player.resources, saveData.challengeRecords, tier, {
        inventory: saveData.inventory, allPets: saveData.pets, teamBondPets: teamPets, onTurn: createTurnRenderer(),
      })
      : await challengeEventDungeon(pet, saveData.player.resources, saveData.challengeRecords, tier, {
        inventory: saveData.inventory, allPets: saveData.pets, onTurn: createTurnRenderer(),
      });

    if (!result.success) { printError(result.message); await pressEnterToContinue(); return stagedSaveData; }

    printDivider();
    printBattleOutcome(result.battleResult.winner);
    const remain = Math.max(0, remainingClears - (result.battleResult.winner === 'player' ? 1 : 0));
    printChallengeSettlement({
      title: `${result.event.name} T${result.tier}`,
      settlement: result.settlement,
      extraResources: result.settlement.extraRewards,
      extraNote: chalk.gray(t('challenge.eventRemainNote', { c: remain })),
    }, printDropsSummary);

    const { printLevelUp } = await import('../display.js');
    if (result.settlement.petResults?.length) {
      for (const pr of result.settlement.petResults) {
        if (pr.leveledUp) printLevelUp(pr.updatedPet.name, pr.newLevel - 1, pr.newLevel);
      }
    } else if (result.settlement.leveledUp) {
      printLevelUp(pet.name, result.settlement.newLevel - 1, result.settlement.newLevel);
    }

    stagedSaveData = applyChallengeResult(saveData, pet, result);
    await pressEnterToContinue();
    return stagedSaveData;
  });
}
