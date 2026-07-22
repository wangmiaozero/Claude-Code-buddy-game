/**
 * 存档管理菜单
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { SaveManagementService } from '../../services/SaveManagementService.js';
import { printDivider, printInfo } from '../display.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, promptActionMenu, withPromptSaveContext } from '../menuUtils.js';
import { t } from '../../i18n/index.js';

async function pressEnter() {
  await inquirer.prompt([{ type: 'input', name: '_', message: chalk.gray(t('common.pressEnter')) }]);
}

async function handleBackup(storage) {
  const result = SaveManagementService.createBackup(storage.getPath());
  if (result.success) {
    console.log(chalk.green(`\n${t('save.backupSuccess', { path: result.backupPath })}`));
  } else {
    console.log(chalk.red(`\n${result.message}`));
  }
  await pressEnter();
}

async function handleRestore(saveData, storage) {
  const backups = SaveManagementService.listBackups();
  if (backups.length === 0) {
    printInfo(t('save.noBackups'));
    await pressEnter();
    return saveData;
  }

  const choices = backups.slice(0, 10).map(b => ({
    name: `  ${b.timestamp}  ${chalk.gray(b.size)}`,
    value: b.path,
  }));
  choices.push({ name: t('save.cancel'), value: 'cancel' });

  const { selected } = await inquirer.prompt([{
    type: 'list', name: 'selected', message: t('save.chooseBackup'), choices,
  }]);
  if (selected === 'cancel') return saveData;
  const { confirm } = await inquirer.prompt([{
    type: 'confirm', name: 'confirm', default: false,
    message: chalk.red(t('save.restoreConfirm')),
  }]);
  if (!confirm) return saveData;

  const result = SaveManagementService.restoreBackup(selected, storage.getPath());
  if (result.success) {
    console.log(chalk.green(`\n${t('save.restoreSuccess')}`));
    await pressEnter();
    return result.saveData;
  }
  console.log(chalk.red(`\n${t('save.restoreFail', { msg: result.message })}`));
  await pressEnter();
  return saveData;
}

async function handleExport(storage) {
  const result = SaveManagementService.exportSave(storage.getPath());
  if (result.success) {
    console.log(chalk.green(`\n${t('save.exportSuccess', { path: result.exportPath })}`));
    console.log(chalk.gray(t('save.exportNote')));
  } else {
    console.log(chalk.red(`\n${result.message}`));
  }
  await pressEnter();
}

function showSaveInfo(saveData) {
  const info = SaveManagementService.getSaveInfo(saveData);
  if (!info) { console.log(chalk.gray(t('save.noInfo'))); return; }
  console.log(chalk.bold.cyan(`\n${t('title.save')}`));
  console.log(`${t('save.infoVersion')}${chalk.yellow(info.version)}`);
  console.log(`${t('save.infoPlayer')}${chalk.white(info.playerName)}`);
  console.log(`${t('save.infoCreated')}${chalk.gray(info.createdAt)}`);
  console.log(`${t('save.infoPets')}${chalk.cyan(info.petCount)}`);
  console.log(`${t('save.infoLoginDays')}${chalk.green(info.totalLoginDays)}`);
  printDivider();
}

export async function showSaveMenu(saveData, storage) {
  return withPromptSaveContext(() => saveData, async () => {
    const action = await promptActionMenu(chalk.bold(t('save.title')), [
      { name: t('save.backupBtn'), value: 'backup' },
      { name: t('save.restoreBtn'), value: 'restore' },
      { name: t('save.exportBtn'), value: 'export' },
      { name: t('save.infoBtn'), value: 'info' },
    ]);

    if (isMainMenuSignal(action)) return MAIN_MENU_SIGNAL;
    if (action === 'back') return saveData;

    if (action === 'backup') {
      await handleBackup(storage);
    } else if (action === 'restore') {
      saveData = await handleRestore(saveData, storage);
    } else if (action === 'export') {
      await handleExport(storage);
    } else if (action === 'info') {
      showSaveInfo(saveData);
      await pressEnter();
    }

    return showSaveMenu(saveData, storage);
  });
}
