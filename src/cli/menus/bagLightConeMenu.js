/**
 * 光锥背包：列表 / 筛选 / 详情
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import Table from 'cli-table3';
import { printInfo } from '../display.js';
import { t } from '../../i18n/index.js';
import { getLCPassiveDesc } from '../../logic/Equipment.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, mainMenuChoice, promptActionMenu, withPromptSaveContext } from '../menuUtils.js';
import { colorStars, sortByStarsAndTime } from './bagUtils.js';
import { findLightConeOccupantName, formatEquipmentOccupantLabel } from '../../utils/equipmentOccupant.js';

export async function showLightConeBag(saveData) {
  return withPromptSaveContext(() => saveData, async () => {
    let starsFilter = 'all';

    while (true) {
      const lightCones = (saveData.inventory?.lightCones || [])
        .filter(lc => starsFilter === 'all' || lc.stars === starsFilter)
        .sort(sortByStarsAndTime);

      console.log(chalk.bold.cyan(`\n${t('bagLc.title')}`));
      console.log(chalk.gray(t('bagLc.filterResult', { count: lightCones.length })));
      printLightConeTable(lightCones, saveData);

      const action = await promptActionMenu(t('bagLc.action'), [
        { name: t('bagLc.filter'), value: 'filter' },
        ...(lightCones.length === 0 ? [] : [{ name: t('bagLc.detail'), value: 'detail' }]),
      ]);

      if (isMainMenuSignal(action)) return MAIN_MENU_SIGNAL;
      if (action === 'back') return saveData;
      if (action === 'filter') {
        const { stars } = await inquirer.prompt([{
          type: 'list', name: 'stars', message: t('bagLc.filterStars'),
          choices: [
            { name: t('bagLc.filterAll'), value: 'all' },
            { name: t('bagLc.filter5star'), value: 5 },
            { name: t('bagLc.filter4star'), value: 4 },
            { name: t('bagLc.filter3star'), value: 3 },
          ],
        }]);
        starsFilter = stars;
        continue;
      }

      saveData = await inspectLightCone(saveData, lightCones);
      if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;
    }
  });
}

function printLightConeTable(lightCones, saveData) {
  if (lightCones.length === 0) { printInfo(t('bagLc.empty')); return; }
  const pets = saveData?.pets || [];
  const table = new Table({
    head: [
      t('bagLc.tableHead.name'), t('bagLc.tableHead.stars'), t('bagLc.tableHead.superimpose'),
      t('bagLc.tableHead.stats'), t('bagLc.tableHead.locked'), t('bagLc.tableHead.owner'),
    ],
    colWidths: [16, 8, 8, 34, 8, 20],
    style: { border: ['gray'] },
  });
  for (const lc of lightCones.slice(0, 10)) {
    const wearer = findLightConeOccupantName(lc.id, pets);
    table.push([
      lc.name, colorStars(lc.stars), t('bagLc.superimposeLevel', { n: lc.superimposition }),
      `HP ${lc.baseHp} / ATK ${lc.baseAtk} / DEF ${lc.baseDef}`,
      lc.locked ? chalk.red(t('bagLc.yes')) : chalk.gray(t('bagLc.no')),
      chalk.yellow(formatEquipmentOccupantLabel(wearer)),
    ]);
  }
  console.log(table.toString());
  if (lightCones.length > 10) console.log(chalk.gray(t('bagLc.showMore', { count: lightCones.length })));
}

async function inspectLightCone(saveData, lightCones) {
  const { lightConeId } = await inquirer.prompt([{
    type: 'list', name: 'lightConeId', message: t('bagLc.choose'),
    choices: [
      ...lightCones.slice(0, 50).map(lc => {
        const wearer = findLightConeOccupantName(lc.id, saveData.pets || []);
        const occ = chalk.yellow(` ${formatEquipmentOccupantLabel(wearer)}`);
        return {
          name: `${colorStars(lc.stars)} ${lc.name}  叠影${lc.superimposition}阶${lc.locked ? ' 🔒' : ''}${occ}`,
          value: lc.id,
        };
      }),
      { name: t('bagLc.back'), value: 'back' },
      mainMenuChoice(),
    ],
  }]);

  if (isMainMenuSignal(lightConeId)) return MAIN_MENU_SIGNAL;
  if (lightConeId === 'back') return saveData;

  const lightCone = (saveData.inventory?.lightCones || []).find(item => item.id === lightConeId);
  if (!lightCone) return saveData;

  const wearer = findLightConeOccupantName(lightCone.id, saveData.pets || []);
  console.log(chalk.bold(`\n${colorStars(lightCone.stars)} ${lightCone.name}`));
  console.log(`  ${t('bagLc.owner')}${chalk.yellow(formatEquipmentOccupantLabel(wearer))}`);
  console.log(`  ${t('bagLc.superimposeLine', { n: lightCone.superimposition })}`);
  console.log(`  ${t('bagLc.statsLine', { hp: lightCone.baseHp, atk: lightCone.baseAtk, def: lightCone.baseDef })}`);
  console.log(chalk.magenta(`  ${t('bagLc.passive')}${getLCPassiveDesc(lightCone)}`));

  const action = await promptActionMenu(t('bagLc.action'), [
    { name: lightCone.locked ? t('bagLc.toggleUnlock') : t('bagLc.toggleLock'), value: 'toggle' },
  ]);
  if (isMainMenuSignal(action)) return MAIN_MENU_SIGNAL;
  if (action === 'back') return saveData;

  return {
    ...saveData,
    inventory: {
      ...saveData.inventory,
      lightCones: saveData.inventory.lightCones.map(item =>
        item.id === lightCone.id ? { ...item, locked: !item.locked } : item
      ),
    },
  };
}
