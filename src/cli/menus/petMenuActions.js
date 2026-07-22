/**
 * 宠物日常操作：喂食 / 训练
 */

import chalk from 'chalk';
import { printSuccess, printError, printLevelUp } from '../display.js';
import { PetService } from '../../services/PetService.js';
import { DailyService } from '../../services/DailyService.js';
import { ResourceService } from '../../services/ResourceService.js';
import {
  addPlayerExp,
  calcPlayerDailyActionExp,
  formatAdventurerExpLine,
  formatAdventurerLevelUpLine,
} from '../../services/PlayerProgressionService.js';
import { t } from '../../i18n/index.js';

export async function handleFeed(saveData, pet) {
  const result = PetService.feed(pet, saveData.player.resources);

  if (!result.success) {
    printError(result.message);
    return saveData;
  }

  console.log(chalk.cyan(`\n${result.message}`));
  console.log(chalk.gray(`  ${t('petAction.expGain', { exp: result.expGained, intimacy: result.intimacyGained })}`));
  if (result.moodChange) console.log(chalk.yellow(`  ${t('petAction.moodChange', { mood: result.moodChange })}`));
  if (result.leveledUp) printLevelUp(pet.name, result.newLevel - 1, result.newLevel);

  const dailyResult = DailyService.markFirstAction(saveData.daily, 'firstFeed');
  if (!dailyResult.alreadyDone && dailyResult.reward) printSuccess(dailyResult.reward.message);

  const px = calcPlayerDailyActionExp('feed');
  const pl = addPlayerExp(saveData.player.playerTotalExp || 0, px);
  if (px > 0) console.log(chalk.gray(formatAdventurerExpLine(px)));
  if (pl.leveledUp) {
    console.log(chalk.yellow.bold(formatAdventurerLevelUpLine(saveData.player, saveData.pets, pl.oldLevel, pl.newLevel)));
  }

  return {
    ...saveData,
    pets: saveData.pets.map(p => p.id === pet.id ? result.updatedPet : p),
    player: {
      ...saveData.player,
      playerTotalExp: pl.newTotalExp,
      playerLevel: pl.newLevel,
      resources: dailyResult.alreadyDone
        ? result.newResources
        : ResourceService.add(result.newResources, dailyResult.reward || {}),
    },
    daily: dailyResult.updatedDaily,
  };
}

export async function handleTrain(saveData, pet) {
  const result = PetService.train(pet, saveData.player.resources);

  if (!result.success) {
    printError(result.message);
    return saveData;
  }

  console.log(chalk.cyan(`\n${result.message}`));
  console.log(chalk.gray(`  ${t('petAction.expGain', { exp: result.expGained, intimacy: result.intimacyGained })}`));
  if (result.leveledUp) printLevelUp(pet.name, result.newLevel - 1, result.newLevel);

  const dailyResult = DailyService.markFirstAction(saveData.daily, 'firstTrain');
  if (!dailyResult.alreadyDone && dailyResult.reward) printSuccess(dailyResult.reward.message);

  const px = calcPlayerDailyActionExp('train');
  const pl = addPlayerExp(saveData.player.playerTotalExp || 0, px);
  if (px > 0) console.log(chalk.gray(formatAdventurerExpLine(px)));
  if (pl.leveledUp) {
    console.log(chalk.yellow.bold(formatAdventurerLevelUpLine(saveData.player, saveData.pets, pl.oldLevel, pl.newLevel)));
  }

  return {
    ...saveData,
    pets: saveData.pets.map(p => p.id === pet.id ? result.updatedPet : p),
    player: {
      ...saveData.player,
      playerTotalExp: pl.newTotalExp,
      playerLevel: pl.newLevel,
      resources: dailyResult.alreadyDone
        ? result.newResources
        : ResourceService.add(result.newResources, dailyResult.reward || {}),
    },
    daily: dailyResult.updatedDaily,
  };
}
