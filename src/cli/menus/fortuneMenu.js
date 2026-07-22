/**
 * 祈福菜单 — 程序员终端黄历 × 宠物陪伴日签
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { FortuneService } from '../../services/FortuneService.js';
import { getActivePet } from '../../models/SaveData.js';
import { t } from '../../i18n/index.js';

const LEVEL_STYLE = {
  great: chalk.bold.red,
  good:  chalk.bold.yellow,
  mid:   chalk.bold.cyan,
  small: chalk.bold.green,
  last:  chalk.bold.gray,
  bad:   chalk.bold.magenta,
};

function renderFortune(result, petName, isNew) {
  const styleFn = LEVEL_STYLE[result.level] ?? chalk.bold.white;
  const header = isNew
    ? chalk.gray(t('fortune.locked'))
    : chalk.gray(t('fortune.alreadyDrawn'));

  console.log();
  console.log(chalk.bold.white('  ══════════════════════════════'));
  console.log(chalk.bold.white(`       ${t('fortune.header')}`));
  console.log(chalk.bold.white('  ══════════════════════════════'));
  console.log();
  console.log(`  ${header}`);
  console.log();
  console.log(`  ${t('fortune.todayLuck')}  ${styleFn(result.levelLabel)}`);
  console.log();
  console.log(chalk.green(`  ${t('fortune.suitable')}`));
  for (const s of result.suitable) {
    console.log(chalk.green(`    ✓  ${s}`));
  }
  console.log();
  console.log(chalk.red(`  ${t('fortune.unsuitable')}`));
  for (const u of result.unsuitable) {
    console.log(chalk.red(`    ✗  ${u}`));
  }
  console.log();
  console.log(chalk.gray('  ──────────────────────────────'));
  console.log(`  ${chalk.cyan(t('fortune.devTip'))}  ${result.devTip}`);
  console.log();
  console.log(`  ${chalk.yellow(t('fortune.petSays', { name: petName }))}  ${result.petTip}`);
  console.log();
  console.log(chalk.gray('  ──────────────────────────────'));
  console.log(`  ${t('fortune.luckyNumber')}  ${chalk.bold.yellow(result.luckyNumber)}    ${t('fortune.luckyColor')}  ${chalk.bold.cyan(result.luckyColor)}`);
  console.log();
  console.log(chalk.bold.white('  ══════════════════════════════'));
  console.log();
}

export async function showFortuneMenu(saveData) {
  const pet = getActivePet(saveData);
  const petName = pet?.name ?? t('fortune.petDefault');

  const { saveData: updatedSaveData, result, isNew } = FortuneService.draw(saveData);

  console.clear();
  renderFortune(result, petName, isNew);

  await inquirer.prompt([{
    type: 'input',
    name: '_',
    message: chalk.gray(t('common.pressEnterBack')),
  }]);

  return updatedSaveData;
}
