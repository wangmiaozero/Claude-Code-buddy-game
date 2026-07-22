/**
 * 遗器背包：列表 / 筛选 / 详情 / 批量分解 / 一键锁定
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import Table from 'cli-table3';
import { printSuccess, printInfo } from '../display.js';
import { t } from '../../i18n/index.js';
import { RELIC_SETS, RELIC_SLOTS, SLOT_NAMES, getRelicSetName } from '../../logic/Equipment.js';
import { filterJunkRelics, filterDecomposable, decomposeRelics, calcDecomposeReturn } from '../../services/RelicService.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, mainMenuChoice, promptActionMenu, withPromptSaveContext } from '../menuUtils.js';
import { colorStars, formatStat, sortByNewestAndStars } from './bagUtils.js';
import { findRelicOccupantName, formatEquipmentOccupantLabel } from '../../utils/equipmentOccupant.js';

export async function showRelicBag(saveData) {
  return withPromptSaveContext(() => saveData, async () => {
    let filters = { slot: 'all', stars: 'all', setId: 'all', locked: 'all' };

    while (true) {
      const relics = applyRelicFilters(saveData.inventory?.relics || [], filters);

      console.log(chalk.bold.cyan(`\n${t('bagRelic.title')}`));
      console.log(chalk.gray(t('bagRelic.filterResult', { count: relics.length })));
      printRelicTable(relics, saveData);

      const action = await promptActionMenu(t('bagRelic.action'), [
        { name: t('bagRelic.filter'), value: 'filter' },
        ...(relics.length === 0 ? [] : [{ name: t('bagRelic.detail'), value: 'detail' }]),
        { name: t('bagRelic.batchDecompose'), value: 'batch_decompose' },
        { name: t('bagRelic.smartLock'), value: 'smart_lock' },
      ]);

      if (isMainMenuSignal(action)) return MAIN_MENU_SIGNAL;
      if (action === 'back') return saveData;
      if (action === 'filter') { filters = await promptRelicFilters(filters); continue; }
      if (action === 'batch_decompose') { saveData = await handleBatchDecompose(saveData); continue; }
      if (action === 'smart_lock') { saveData = await handleSmartLock(saveData); continue; }

      saveData = await inspectRelic(saveData, relics);
      if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;
    }
  });
}

async function promptRelicFilters(current) {
  return inquirer.prompt([
    {
      type: 'list', name: 'slot', message: t('bagRelic.filterSlot'),
      choices: [{ name: t('bagRelic.filterAll'), value: 'all' }, ...RELIC_SLOTS.map(slot => ({ name: SLOT_NAMES[slot], value: slot }))],
      default: current.slot,
    },
    {
      type: 'list', name: 'stars', message: t('bagRelic.filterStars'),
      choices: [
        { name: t('bagRelic.filterAll'), value: 'all' },
        { name: t('bagRelic.filter5star'), value: 5 },
        { name: t('bagRelic.filter4star'), value: 4 },
        { name: t('bagRelic.filter3star'), value: 3 },
      ],
      default: current.stars,
    },
    {
      type: 'list', name: 'setId', message: t('bagRelic.filterSet'),
      choices: [{ name: t('bagRelic.filterAll'), value: 'all' }, ...Object.values(RELIC_SETS).map(set => ({ name: set.name, value: set.id }))],
      default: current.setId,
    },
    {
      type: 'list', name: 'locked', message: t('bagRelic.filterLocked'),
      choices: [
        { name: t('bagRelic.filterAll'), value: 'all' },
        { name: t('bagRelic.filterOnlyLocked'), value: 'locked' },
        { name: t('bagRelic.filterOnlyUnlocked'), value: 'unlocked' },
      ],
      default: current.locked,
    },
  ]);
}

function applyRelicFilters(relics, filters) {
  return [...relics]
    .filter(r => filters.slot === 'all' || r.slot === filters.slot)
    .filter(r => filters.stars === 'all' || r.stars === filters.stars)
    .filter(r => filters.setId === 'all' || r.setId === filters.setId)
    .filter(r => (
      filters.locked === 'all' ||
      (filters.locked === 'locked' && r.locked) ||
      (filters.locked === 'unlocked' && !r.locked)
    ))
    .sort(sortByNewestAndStars);
}

function printRelicTable(relics, saveData) {
  if (relics.length === 0) { printInfo(t('bagRelic.empty')); return; }
  const pets = saveData?.pets || [];
  const table = new Table({
    head: [
      t('bagRelic.tableHead.slot'), t('bagRelic.tableHead.set'), t('bagRelic.tableHead.stars'),
      t('bagRelic.tableHead.level'), t('bagRelic.tableHead.mainStat'), t('bagRelic.tableHead.locked'), t('bagRelic.tableHead.owner'),
    ],
    colWidths: [8, 14, 8, 8, 18, 8, 20],
    style: { border: ['gray'] },
  });
  for (const relic of relics.slice(0, 12)) {
    const wearer = findRelicOccupantName(relic.id, pets);
    table.push([
      SLOT_NAMES[relic.slot], getRelicSetName(relic.setId),
      colorStars(relic.stars), `Lv.${relic.level}`,
      formatStat(relic.mainStat.key, relic.mainStat.value),
      relic.locked ? chalk.red(t('bagRelic.yes')) : chalk.gray(t('bagRelic.no')),
      chalk.yellow(formatEquipmentOccupantLabel(wearer)),
    ]);
  }
  console.log(table.toString());
  if (relics.length > 12) console.log(chalk.gray(t('bagRelic.showMore', { count: relics.length })));
}

async function inspectRelic(saveData, relics) {
  const { relicId } = await inquirer.prompt([{
    type: 'list', name: 'relicId', message: t('bagRelic.choose'),
    choices: [
      ...relics.slice(0, 50).map(relic => {
        const wearer = findRelicOccupantName(relic.id, saveData.pets || []);
        const occ = chalk.yellow(` ${formatEquipmentOccupantLabel(wearer)}`);
        return {
          name: `${colorStars(relic.stars)} ${getRelicSetName(relic.setId)} · ${SLOT_NAMES[relic.slot]} Lv.${relic.level}${relic.locked ? ' 🔒' : ''}${occ}`,
          value: relic.id,
        };
      }),
      { name: t('bagRelic.back'), value: 'back' },
      mainMenuChoice(),
    ],
  }]);

  if (isMainMenuSignal(relicId)) return MAIN_MENU_SIGNAL;
  if (relicId === 'back') return saveData;

  const relic = (saveData.inventory?.relics || []).find(item => item.id === relicId);
  if (!relic) return saveData;

  const wearer = findRelicOccupantName(relic.id, saveData.pets || []);
  console.log(chalk.bold(`\n${colorStars(relic.stars)} ${getRelicSetName(relic.setId)} · ${SLOT_NAMES[relic.slot]}`));
  console.log(`  ${t('bagRelic.owner')}${chalk.yellow(formatEquipmentOccupantLabel(wearer))}`);
  console.log(`  ${t('bagRelic.levelLine', { level: relic.level })}  ${relic.locked ? chalk.red(t('bagRelic.locked')) : chalk.gray(t('bagRelic.unlocked'))}`);
  console.log(`  ${t('bagRelic.mainStatLine')}${formatStat(relic.mainStat.key, relic.mainStat.value)}`);
  console.log(`  ${t('bagRelic.subStatLine')}`);
  for (const sub of relic.subStats) {
    console.log(`    · ${formatStat(sub.key, sub.value)} ${chalk.gray(t('bagRelic.subStatRolls', { rolls: sub.rolls }))}`);
  }

  const action = await promptActionMenu(t('bagRelic.action'), [
    { name: relic.locked ? t('bagRelic.toggleUnlock') : t('bagRelic.toggleLock'), value: 'toggle' },
  ]);
  if (isMainMenuSignal(action)) return MAIN_MENU_SIGNAL;
  if (action === 'back') return saveData;

  return {
    ...saveData,
    inventory: {
      ...saveData.inventory,
      relics: saveData.inventory.relics.map(item => item.id === relic.id ? { ...item, locked: !item.locked } : item),
    },
  };
}

async function handleBatchDecompose(saveData) {
  const allRelics = saveData.inventory?.relics || [];
  const junk = filterJunkRelics(allRelics, saveData.pets);
  const decomposable3 = filterDecomposable(allRelics, saveData.pets, { stars: 3 });
  const decomposable4 = filterDecomposable(allRelics, saveData.pets, { stars: 4 });
  const allDecomposable = filterDecomposable(allRelics, saveData.pets);

  console.log(chalk.bold.cyan(`\n${t('bagRelic.batchTitle')}`));
  console.log(chalk.gray(t('bagRelic.batchSummary', { junk: junk.length, s3: decomposable3.length, s4: decomposable4.length })));

  const { mode } = await inquirer.prompt([{
    type: 'list', name: 'mode', message: t('bagRelic.batchChoose'),
    choices: [
      { name: t('bagRelic.batchJunk', { count: junk.length }), value: 'junk', disabled: junk.length === 0 },
      { name: t('bagRelic.batch3star', { count: decomposable3.length }), value: '3star', disabled: decomposable3.length === 0 },
      { name: t('bagRelic.batch4star', { count: decomposable4.length }), value: '4star', disabled: decomposable4.length === 0 },
      { name: t('bagRelic.batchAll', { count: allDecomposable.length }), value: 'all', disabled: allDecomposable.length === 0 },
      { name: t('bagRelic.cancel'), value: 'cancel' },
    ],
  }]);
  if (mode === 'cancel') return saveData;

  const targets = { junk, '3star': decomposable3, '4star': decomposable4, all: allDecomposable }[mode] || [];
  if (!targets.length) { printInfo(t('bagRelic.batchNone')); return saveData; }

  let totalDust = 0, totalGold = 0;
  for (const r of targets) { const ret = calcDecomposeReturn(r); totalDust += ret.relicDust; totalGold += ret.gold; }
  console.log(chalk.yellow(`\n${t('bagRelic.batchPreview', { count: targets.length, dust: totalDust, gold: totalGold })}`));

  const { confirm } = await inquirer.prompt([{ type: 'confirm', name: 'confirm', message: t('bagRelic.batchConfirm'), default: false }]);
  if (!confirm) return saveData;

  const result = decomposeRelics(targets.map(r => r.id), saveData.inventory, saveData.player.resources, saveData.pets);
  if (!result.success) { printInfo(result.message); return saveData; }

  printSuccess(result.message);
  return {
    ...saveData,
    player: { ...saveData.player, resources: result.newResources },
    inventory: { ...saveData.inventory, relics: result.newRelics },
  };
}

async function handleSmartLock(saveData) {
  const allRelics = saveData.inventory?.relics || [];
  const junk = filterJunkRelics(allRelics, saveData.pets);
  const highValue = allRelics.filter(r => r.stars === 5 && !r.locked);
  const locked = allRelics.filter(r => r.locked);

  console.log(chalk.bold.cyan(`\n${t('bagRelic.smartTitle')}`));
  console.log(chalk.gray(t('bagRelic.smartSummary', { high: highValue.length, locked: locked.length, junk: junk.length })));

  const { action } = await inquirer.prompt([{
    type: 'list', name: 'action', message: t('bagRelic.action'),
    choices: [
      { name: t('bagRelic.smartLock5', { count: highValue.length }), value: 'lock5', disabled: highValue.length === 0 },
      { name: t('bagRelic.smartUnlockAll', { count: locked.length }), value: 'unlock_all', disabled: locked.length === 0 },
      { name: t('bagRelic.smartShowJunk', { count: junk.length }), value: 'show_junk', disabled: junk.length === 0 },
      { name: t('bagRelic.smartDecomposeJunk', { count: junk.length }), value: 'decompose_junk', disabled: junk.length === 0 },
      { name: t('bagRelic.cancel'), value: 'cancel' },
    ],
  }]);

  if (action === 'cancel') return saveData;

  if (action === 'lock5') {
    const ids = new Set(highValue.map(r => r.id));
    printSuccess(t('bagRelic.locked5Success', { count: highValue.length }));
    return { ...saveData, inventory: { ...saveData.inventory, relics: allRelics.map(r => ids.has(r.id) ? { ...r, locked: true } : r) } };
  }

  if (action === 'unlock_all') {
    const { confirm } = await inquirer.prompt([{ type: 'confirm', name: 'confirm', message: t('bagRelic.unlockConfirm', { count: locked.length }), default: false }]);
    if (!confirm) return saveData;
    const ids = new Set(locked.map(r => r.id));
    printSuccess(t('bagRelic.unlockSuccess', { count: locked.length }));
    return { ...saveData, inventory: { ...saveData.inventory, relics: allRelics.map(r => ids.has(r.id) ? { ...r, locked: false } : r) } };
  }

  if (action === 'show_junk') {
    console.log(chalk.yellow(`\n${t('bagRelic.junkList', { count: junk.length })}`));
    for (const r of junk) {
      console.log(chalk.gray(`  · ${getRelicSetName(r.setId)} · ${SLOT_NAMES[r.slot]} · ${colorStars(r.stars)} Lv.${r.level}`));
    }
    await inquirer.prompt([{ type: 'input', name: '_', message: chalk.gray(t('bagRelic.pressEnter')) }]);
    return saveData;
  }

  if (action === 'decompose_junk') {
    let totalDust = 0, totalGold = 0;
    for (const r of junk) { const ret = calcDecomposeReturn(r); totalDust += ret.relicDust; totalGold += ret.gold; }
    console.log(chalk.yellow(`\n${t('bagRelic.decomposeJunkPreview', { count: junk.length, dust: totalDust, gold: totalGold })}`));
    const { confirm } = await inquirer.prompt([{ type: 'confirm', name: 'confirm', message: t('bagRelic.confirm'), default: false }]);
    if (!confirm) return saveData;

    const result = decomposeRelics(junk.map(r => r.id), saveData.inventory, saveData.player.resources, saveData.pets);
    if (!result.success) { printInfo(result.message); return saveData; }
    printSuccess(result.message);
    return {
      ...saveData,
      player: { ...saveData.player, resources: result.newResources },
      inventory: { ...saveData.inventory, relics: result.newRelics },
    };
  }

  return saveData;
}
