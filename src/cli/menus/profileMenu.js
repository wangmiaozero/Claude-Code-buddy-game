/**
 * 个人信息菜单
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import boxen from 'boxen';
import { calcPlayerLevel, getPlayerDisplayName } from '../../services/PlayerProgressionService.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, promptActionMenu, withPromptSaveContext } from '../menuUtils.js';
import { t } from '../../i18n/index.js';

function printProfileCard(saveData) {
  const player = saveData.player || {};
  const pet = saveData.pets.find(item => item.id === saveData.activePetId) || saveData.pets[0];
  const pl = calcPlayerLevel(player.playerTotalExp || 0);
  const lines = [
    `${t('profile.explorer')}${chalk.bold.white(getPlayerDisplayName(player, saveData.pets))}`,
    `${t('profile.level')}Lv.${chalk.yellow(pl.level)}`,
    `${t('profile.totalExp')}${chalk.cyan(player.playerTotalExp || 0)}`,
    ``,
    `${t('profile.mainPet')}${pet ? chalk.magenta(pet.name) : chalk.gray(t('profile.none'))}`,
    `${chalk.gray(t('profile.nameFixed'))}`,
  ];
  console.log(boxen(lines.join('\n'), {
    title: t('title.profile'),
    titleAlignment: 'center',
    padding: 1,
    borderColor: 'cyan',
    borderStyle: 'round',
  }));
}

async function renamePlayer(saveData) {
  const raw = typeof saveData.player?.name === 'string' ? saveData.player.name.trim() : '';
  const currentName = raw || t('profile.defaultName');
  const { newName } = await inquirer.prompt([{
    type: 'input',
    name: 'newName',
    message: t('profile.renamePrompt'),
    default: currentName,
    validate: value => {
      const name = value.trim();
      if (!name) return t('profile.validateEmpty');
      if (name.length > 16) return t('profile.validateTooLong');
      if (saveData.pets.some(p => p.name === name)) return t('profile.validateDuplicate');
      return true;
    },
    filter: value => value.trim(),
  }]);

  if (newName === currentName) {
    console.log(chalk.gray(`\n${t('profile.unchanged')}`));
    return saveData;
  }

  console.log(chalk.green(`\n${t('profile.renamed', { name: newName })}`));
  return {
    ...saveData,
    player: {
      ...saveData.player,
      name: newName,
    },
    playerName: newName,
  };
}

export async function showProfileMenu(saveData) {
  return withPromptSaveContext(() => saveData, async () => {
    while (true) {
      console.log();
      printProfileCard(saveData);

      const action = await promptActionMenu(chalk.bold(t('profile.title')), [
        { name: `  ${t('profile.rename')}`, value: 'rename' },
      ]);

      if (isMainMenuSignal(action)) return MAIN_MENU_SIGNAL;
      if (action === 'back') return saveData;
      if (action === 'rename') {
        saveData = await renamePlayer(saveData);
      }
    }
  });
}
