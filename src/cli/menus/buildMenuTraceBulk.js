/**
 * 行迹批量升级（从 buildMenu 拆出，控制单文件行数）
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { t } from '../../i18n/index.js';
import {
  listUpgradeableSkills,
  getSkillLevel,
  cumulativeSkillUpgradeCost,
  upgradeSkillToLevel,
  upgradeSkillToMaxAffordable,
  buildSkillGrowthSummary,
} from '../../services/SkillGrowthService.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, mainMenuChoice } from '../menuUtils.js';

async function pressEnter() {
  await inquirer.prompt([{ type: 'input', name: '_', message: chalk.gray(t('trace.bulk.pressEnter')) }]);
}

export async function handleTraceBulkUpgrade(saveData, pet) {
  const skills = listUpgradeableSkills(pet);
  if (!skills.length) {
    console.log(chalk.yellow(t('trace.bulk.noNodes')));
    await pressEnter();
    return saveData;
  }

  const { skillId } = await inquirer.prompt([{
    type: 'list',
    name: 'skillId',
    message: t('trace.bulk.chooseNode'),
    choices: [
      ...skills.map(skill => {
        const lv = getSkillLevel(pet, skill.id);
        return { name: `${skill.name}  Lv.${lv}/5`, value: skill.id };
      }),
      { name: t('trace.bulk.cancel'), value: 'cancel' },
      mainMenuChoice(),
    ],
    pageSize: 12,
  }]);
  if (isMainMenuSignal(skillId)) return MAIN_MENU_SIGNAL;
  if (skillId === 'cancel') return saveData;

  const cur = getSkillLevel(pet, skillId);
  if (cur >= 5) {
    console.log(chalk.yellow(t('trace.bulk.maxed')));
    await pressEnter();
    return saveData;
  }

  const { mode } = await inquirer.prompt([{
    type: 'list',
    name: 'mode',
    message: t('trace.bulk.chooseMode'),
    choices: [
      { name: t('trace.bulk.plus1'), value: '1' },
      { name: t('trace.bulk.plus5', { max: Math.min(5, cur + 5) }), value: '5' },
      { name: t('trace.bulk.toMax'), value: 'max' },
      { name: t('trace.bulk.full'), value: 'full' },
      { name: t('trace.bulk.back'), value: 'back' },
    ],
  }]);
  if (isMainMenuSignal(mode)) return MAIN_MENU_SIGNAL;
  if (mode === 'back') return saveData;

  let target = cur + 1;
  if (mode === '5') target = Math.min(5, cur + 5);
  if (mode === 'max' || mode === 'full') target = 5;

  const preview = buildSkillGrowthSummary(skillId, pet);
  const cum = cumulativeSkillUpgradeCost(skillId, cur, target);
  console.log(chalk.bold(`\n${preview.skill.name}  Lv.${cur} → Lv.${target}`));
  console.log(chalk.gray(t('trace.bulk.preview', { books: cum.skillBooks, gold: cum.gold })));
  console.log(chalk.gray(preview.description));

  const { confirm } = await inquirer.prompt([{
    type: 'confirm', name: 'confirm', message: t('trace.bulk.confirm'), default: true,
  }]);
  if (!confirm) return saveData;

  let res;
  if (mode === '1') {
    res = upgradeSkillToLevel(pet, saveData.player.resources, skillId, cur + 1);
  } else if (mode === 'full') {
    res = upgradeSkillToMaxAffordable(pet, saveData.player.resources, skillId);
  } else {
    res = upgradeSkillToLevel(pet, saveData.player.resources, skillId, target);
  }

  if (!res.success) {
    console.log(chalk.red(res.message));
    await pressEnter();
    return saveData;
  }

  console.log(chalk.green(t('trace.bulk.upgraded', { level: getSkillLevel(res.pet, skillId) })));
  await pressEnter();
  return {
    ...saveData,
    pets: saveData.pets.map(item => item.id === pet.id ? res.pet : item),
    player: { ...saveData.player, resources: res.resources },
  };
}
