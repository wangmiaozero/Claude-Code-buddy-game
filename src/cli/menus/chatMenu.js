/**
 * 聊天菜单
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { ChatService } from '../../services/ChatService.js';
import { DailyService } from '../../services/DailyService.js';
import { ResourceService } from '../../services/ResourceService.js';
import { printPetSpeech, printSuccess, printDivider, colorPetRarity, colorElement } from '../display.js';
import { now } from '../../utils/time.js';
import { PET_TEMPLATES } from '../../config/pets.config.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, promptActionMenu, withPromptSaveContext, mainMenuChoice } from '../menuUtils.js';
import {
  addPlayerExp,
  calcPlayerDailyActionExp,
  formatAdventurerExpLine,
  formatAdventurerLevelUpLine,
} from '../../services/PlayerProgressionService.js';
import { calcLevelFromExpForPet } from '../../core/experience.js';
import { getSeriesLabel } from '../../utils/seriesLabel.js';
import { getTeamSlotIndex } from '../../services/TeamService.js';
import { t } from '../../i18n/index.js';

export async function showChatMenu(saveData) {
  return withPromptSaveContext(() => saveData, async () => {
    const pets = saveData.pets || [];
    if (pets.length === 0) return saveData;

    // ── 选择聊天对象 ──
    const choices = pets.map(p => {
      const tpl = PET_TEMPLATES[p.speciesId];
      const { level } = calcLevelFromExpForPet(p);
      const label = getSeriesLabel(tpl);
      const isLeader = p.id === saveData.activePetId;
      const slotIdx = getTeamSlotIndex(saveData.team, p.id);
      const slotMark = isLeader ? chalk.green(` ${t('chat.leader')}`) : (slotIdx >= 0 ? chalk.cyan(` ${t('chat.inTeam')}`) : '');
      return {
        name: `${chalk.bold(p.name)}  Lv.${level}  ${colorPetRarity(p)}  ${colorElement(p.element)}  ${chalk.gray(label)}${slotMark}`,
        value: p.id,
      };
    });
    choices.push({ name: '← 返回', value: 'back' });
    choices.push(mainMenuChoice());

    const { targetId } = await inquirer.prompt([{
      type: 'list',
      name: 'targetId',
      message: chalk.bold(t('chat.selectTarget')),
      choices,
      pageSize: 12,
    }]);

    if (isMainMenuSignal(targetId)) return MAIN_MENU_SIGNAL;
    if (targetId === 'back') return saveData;

    const pet = pets.find(p => p.id === targetId);
    if (!pet) return saveData;

    const template = PET_TEMPLATES[pet.speciesId];
    const isCharacter = template?.series === 'warp_lane';
    console.log(chalk.bold.cyan(`\n${t('title.chat')}`));
    printDivider();

  // 构建上下文
  const isLongAbsence = ChatService.isLongAbsence(pet.lastInteractAt || now());
  const context = {
    isLongAbsence,
    consecutiveLogin: saveData.player.consecutiveLoginDays,
    lastBattleResult: saveData._lastBattleResult,
    overTraining: (pet.trainingCount || 0) > 0 && (pet.trainingCount % 10 === 0),
  };

  const action = await promptActionMenu(t('chat.methodPrompt'), [
    { name: isCharacter ? t('chat.talkCharacter', { name: pet.name }) : t('chat.talkPet', { name: pet.name }), value: 'chat' },
  ]);

  if (isMainMenuSignal(action)) return MAIN_MENU_SIGNAL;
  if (action === 'back') return saveData;

  // 执行聊天
  const result = ChatService.chat(pet, context);
  console.log();
  printPetSpeech(pet.name, result.message);
  console.log(chalk.gray(`  ${t('petAction.expGain', { exp: result.expGained, intimacy: result.intimacyGained })}`));

  if (result.leveledUp) {
    console.log(chalk.yellow(`  ${t('chat.levelUp', { name: pet.name, level: result.newLevel })}`));
  }

  // 每日首次聊天奖励
  const dailyResult = DailyService.markFirstAction(saveData.daily, 'firstChat');
  if (!dailyResult.alreadyDone && dailyResult.reward) {
    printSuccess(dailyResult.reward.message);
    saveData = {
      ...saveData,
      player: {
        ...saveData.player,
        resources: ResourceService.add(saveData.player.resources, dailyResult.reward),
      },
      daily: dailyResult.updatedDaily,
    };
  }

  // 更新宠物
  const updatedPet = {
    ...result.updatedPet,
    lastInteractAt: now(),
  };

  const px = calcPlayerDailyActionExp('chat');
  const pl = addPlayerExp(saveData.player.playerTotalExp || 0, px);
  if (px > 0) console.log(chalk.gray(formatAdventurerExpLine(px)));
  if (pl.leveledUp) {
    console.log(chalk.yellow.bold(formatAdventurerLevelUpLine(saveData.player, saveData.pets, pl.oldLevel, pl.newLevel)));
  }

  saveData = {
    ...saveData,
    pets: saveData.pets.map(p => p.id === pet.id ? updatedPet : p),
    player: {
      ...saveData.player,
      playerTotalExp: pl.newTotalExp,
      playerLevel: pl.newLevel,
    },
    _lastBattleResult: null, // 清除战斗结果上下文
  };

  // 继续聊天？
  const { continueChat } = await inquirer.prompt([{
    type: 'confirm',
    name: 'continueChat',
    message: t('chat.continueChat'),
    default: false,
  }]);

    if (continueChat) {
      return showChatMenu(saveData);
    }

    return saveData;
  });
}
