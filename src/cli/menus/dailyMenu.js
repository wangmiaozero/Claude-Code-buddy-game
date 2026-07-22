/**
 * 每日任务菜单
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { DailyService } from '../../services/DailyService.js';
import { ResourceService } from '../../services/ResourceService.js';
import { addExpForPet } from '../../core/experience.js';
import { printSuccess, printError, printInfo, printDivider } from '../display.js';
import { DAILY_BATTLE_TARGET } from '../../config/game.config.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, promptActionMenu, withPromptSaveContext } from '../menuUtils.js';
import { t } from '../../i18n/index.js';

export async function showDailyMenu(saveData) {
  return withPromptSaveContext(() => saveData, async () => {
    const { daily, player } = saveData;
    const summary = DailyService.getSummary(daily, player);

  console.log(chalk.bold.cyan(`\n${t('title.daily')}`));
  console.log(chalk.gray(t('daily.dateInfo', { date: summary.date, days: summary.consecutiveDays })));
  printDivider();

  // 显示任务状态
  console.log(chalk.bold(t('daily.taskStatus')));
  console.log(`  ${summary.checkedIn ? chalk.green('✓') : chalk.gray('○')} ${t('daily.checkIn')}`);
  console.log(`  ${summary.firstChat ? chalk.green('✓') : chalk.gray('○')} ${t('daily.firstChat')}`);
  console.log(`  ${summary.firstFeed ? chalk.green('✓') : chalk.gray('○')} ${t('daily.firstFeed')}`);
  console.log(`  ${summary.firstTrain ? chalk.green('✓') : chalk.gray('○')} ${t('daily.firstTrain')}`);
  console.log(`  ${summary.battleRewardClaimed ? chalk.green('✓') : chalk.gray('○')} ${t('daily.battleTask')} (${summary.battleProgress})`);
  console.log();

  const choices = [];

  if (!summary.checkedIn) {
    choices.push({ name: t('daily.checkInBtn'), value: 'checkin' });
  }
  if (summary.battleProgress === `${DAILY_BATTLE_TARGET}/${DAILY_BATTLE_TARGET}` && !summary.battleRewardClaimed) {
    choices.push({ name: t('daily.claimBattleBtn'), value: 'battle_reward' });
  }
  choices.push({ name: '← 返回', value: 'back' });

  const action = await promptActionMenu(t('common.selectAction'), choices.filter(choice => choice.value !== 'back'));

  if (isMainMenuSignal(action)) return MAIN_MENU_SIGNAL;
  if (action === 'back') return saveData;

  if (action === 'checkin') {
    const result = DailyService.checkIn(saveData.daily, saveData.player);
    if (result.success) {
      printSuccess(result.message);
      const reward = result.reward;
      console.log(chalk.yellow(t('daily.rewardTitle')));
      if (reward.gold) console.log(`  ${t('daily.rewardGold', { label: t('res.gold'), amount: reward.gold })}`);
      if (reward.food) console.log(`  ${t('daily.rewardFood', { label: t('res.food'), amount: reward.food })}`);
      if (reward.trainingTickets) console.log(`  ${t('daily.rewardTicket', { label: t('res.trainingTickets'), amount: reward.trainingTickets })}`);
      if (reward.crystals) console.log(`  ${t('daily.rewardCrystal', { label: t('res.crystals'), amount: reward.crystals })}`);

      saveData = {
        ...saveData,
        daily: result.updatedDaily,
        player: {
          ...saveData.player,
          resources: ResourceService.add(saveData.player.resources, reward),
        },
      };
    } else {
      printError(result.message);
    }
  }

  if (action === 'battle_reward') {
    const result = DailyService.claimBattleReward(saveData.daily);
    if (result.success) {
      printSuccess(t('daily.claimBattleMsg'));
      const reward = result.reward;
      console.log(chalk.yellow(t('daily.rewardTitle')));
      if (reward.gold) console.log(`  ${t('daily.rewardGold', { label: t('res.gold'), amount: reward.gold })}`);
      if (reward.trainingTickets) console.log(`  ${t('daily.rewardTicket', { label: t('res.trainingTickets'), amount: reward.trainingTickets })}`);

      // 经验奖励给宠物
      const pet = saveData.pets.find(p => p.id === saveData.activePetId);
      if (pet && reward.exp) {
        const { newTotalExp, leveledUp, newLevel } = addExpForPet(pet, reward.exp);
        const updatedPet = { ...pet, totalExp: newTotalExp, level: newLevel };
        saveData = {
          ...saveData,
          daily: result.updatedDaily,
          pets: saveData.pets.map(p => p.id === pet.id ? updatedPet : p),
          player: {
            ...saveData.player,
            resources: ResourceService.add(saveData.player.resources, { gold: reward.gold, trainingTickets: reward.trainingTickets }),
          },
        };
        if (leveledUp) console.log(chalk.yellow(`  ${t('daily.petLevelUp', { name: pet.name, level: newLevel })}`));
      }
    } else {
      printError(result.message);
    }
  }

    return saveData;
  });
}
