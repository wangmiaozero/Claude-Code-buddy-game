/**
 * 商店菜单 — 补给 / 遗器 / 光锥 / Boss兑换 / 神秘商人
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import Table from 'cli-table3';
import { printSuccess, printError, printInfo, printDivider } from '../display.js';
import { purchaseItem, purchaseMysteryItem, getMysteryMerchant } from '../../services/ShopService.js';
import { SUPPLY_SHOP, RELIC_SHOP, LC_SHOP, BOSS_EXCHANGE } from '../../config/ShopConfig.js';
import { meetsShopItemLevel } from '../../config/playerUnlocks.js';
import { RELIC_SETS, SLOT_NAMES, STAT_NAMES } from '../../logic/Equipment.js';
import { colorStars } from '../../ui/EquipmentMenu.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, mainMenuChoice, promptActionMenu, withPromptSaveContext } from '../menuUtils.js';
import { t } from '../../i18n/index.js';

export async function showShopMenu(saveData) {
  return withPromptSaveContext(() => saveData, async () => {
    while (true) {
      const r = saveData.player.resources;
      console.log(chalk.bold.cyan(`\n${t('title.shop')}`));
      console.log(
        chalk.yellow(`💰 ${r.gold || 0}`) +
        chalk.gray('  ') +
        chalk.magenta(`💎 ${r.crystals || 0}`) +
        chalk.gray('  ') +
        chalk.yellow(t('shop.res.bossMark', { n: r.bossTokens || 0 })) +
        chalk.gray('  ') +
        chalk.magenta(t('shop.res.lcCore', { n: r.lightConeCores || 0 })) +
        chalk.gray('  ') +
        chalk.cyan(t('shop.res.pass', { n: r.starRailPass || 0 })) +
        chalk.gray('/') +
        chalk.yellow(t('shop.res.special', { n: r.starRailSpecialPass || 0 })),
      );
      printDivider();

    const section = await promptActionMenu(t('shop.selectShop'), [
      { name: t('shop.cat.supply') + chalk.gray(t('shop.cat.supplySub')), value: 'supply' },
      { name: t('shop.cat.relic') + chalk.gray(t('shop.cat.relicSub')), value: 'relic' },
      { name: t('shop.cat.lc') + chalk.gray(t('shop.cat.lcSub')), value: 'lc' },
      { name: t('shop.cat.boss') + chalk.gray(t('shop.cat.bossSub')), value: 'boss' },
      { name: t('shop.cat.mystery') + chalk.gray(t('shop.cat.mysterySub')), value: 'mystery' },
    ]);

    if (isMainMenuSignal(section)) return MAIN_MENU_SIGNAL;
    if (section === 'back') return saveData;
    if (section === 'supply') {
      saveData = await showFixedShop(saveData, SUPPLY_SHOP, t('shop.title.supply'));
      if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;
    }
    if (section === 'relic') {
      saveData = await showFixedShop(saveData, RELIC_SHOP, t('shop.title.relic'));
      if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;
    }
    if (section === 'lc') {
      saveData = await showFixedShop(saveData, LC_SHOP, t('shop.title.lc'));
      if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;
    }
    if (section === 'boss') {
      saveData = await showFixedShop(saveData, BOSS_EXCHANGE, t('shop.title.boss'));
      if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;
    }
    if (section === 'mystery') {
      saveData = await showMysteryMerchant(saveData);
      if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;
    }
    }
  });
}

// ── 固定商店 ──────────────────────────────────────────────────────────────────

async function showFixedShop(saveData, items, title) {
  return withPromptSaveContext(() => saveData, async () => {
    while (true) {
      const r = saveData.player.resources;
      const playerLv = saveData.player.playerLevel || 1;
      console.log(chalk.bold.cyan(`\n${t('shop.header', { title })}`));
      printShopTable(items, r, playerLv);

    const choices = items.map(item => ({
      name: buildItemLabel(item, r, playerLv),
      value: item.id,
      disabled: meetsShopItemLevel(playerLv, item) ? false : t('shop.needLevel', { lv: item.minPlayerLevel }),
    }));
    choices.push({ name: t('common.back'), value: 'back' });

    const { itemId } = await inquirer.prompt([{
      type: 'list',
      name: 'itemId',
      message: t('shop.pickBuy'),
      choices: [...choices, mainMenuChoice()],
    }]);

    if (isMainMenuSignal(itemId)) return MAIN_MENU_SIGNAL;
    if (itemId === 'back') return saveData;

    const item = items.find(i => i.id === itemId);
    const result = purchaseItem(saveData.player.resources, item, playerLv);

    if (!result.success) {
      printError(result.message);
      continue;
    }

    printSuccess(t('shop.buySuccess', { icon: item.icon, name: item.name }));

    let inventory = saveData.inventory;
    if (result.relicDrop) {
      const relic = result.relicDrop;
      const setName = RELIC_SETS[relic.setId]?.name || relic.setId;
      printInfo(
        t('shop.relicPrefix') + `${colorStars(relic.stars)} ${setName} · ${SLOT_NAMES[relic.slot]} · ${STAT_NAMES[relic.mainStat.key] || relic.mainStat.key}`,
      );
      inventory = {
        ...inventory,
        relics: [...(inventory?.relics || []), relic],
      };
    }

      saveData = {
        ...saveData,
        player: { ...saveData.player, resources: result.newResources },
        inventory,
      };
    }
  });
}

// ── 神秘商人 ──────────────────────────────────────────────────────────────────

async function showMysteryMerchant(saveData) {
  return withPromptSaveContext(() => saveData, async () => {
    const playerLv = saveData.player.playerLevel || 1;
    const { items, shopStatus } = getMysteryMerchant(saveData.shopStatus, playerLv);
    saveData = { ...saveData, shopStatus };

    while (true) {
      const r = saveData.player.resources;
      console.log(chalk.bold.cyan(`\n${t('shop.mysteryHeader')}`));
      console.log(chalk.gray(t('shop.mysteryBlurb')));
      printDivider();

    const { items: currentItems } = getMysteryMerchant(saveData.shopStatus, playerLv);
    printMysteryTable(currentItems, r, playerLv);

    const available = currentItems.filter(i => !i.purchased);
    if (!available.length) {
      printInfo(t('shop.mysteryEmpty'));
      await pressEnterToContinue();
      return saveData;
    }

    const choices = currentItems.map(item => ({
      name: buildMysteryLabel(item, r, playerLv),
      value: item.id,
      disabled: item.purchased
        ? t('shop.sold')
        : (!meetsShopItemLevel(playerLv, item) ? t('shop.needLevel', { lv: item.minPlayerLevel }) : false),
    }));
    choices.push({ name: t('common.back'), value: 'back' });

    const { itemId } = await inquirer.prompt([{
      type: 'list',
      name: 'itemId',
      message: t('shop.pickBuy'),
      choices: [...choices, mainMenuChoice()],
    }]);

    if (isMainMenuSignal(itemId)) return MAIN_MENU_SIGNAL;
    if (itemId === 'back') return saveData;

    const result = purchaseMysteryItem(saveData.player.resources, saveData.shopStatus, itemId, playerLv);

    if (!result.success) {
      printError(result.message);
      continue;
    }

    const item = currentItems.find(i => i.id === itemId);
    printSuccess(t('shop.buySuccess', { icon: item.icon, name: item.name }));

    let inventory = saveData.inventory;
    if (result.relicDrop) {
      const relic = result.relicDrop;
      const setName = RELIC_SETS[relic.setId]?.name || relic.setId;
      printInfo(
        t('shop.relicPrefix') + `${colorStars(relic.stars)} ${setName} · ${SLOT_NAMES[relic.slot]}`,
      );
      inventory = {
        ...inventory,
        relics: [...(inventory?.relics || []), relic],
      };
    }

      saveData = {
        ...saveData,
        player: { ...saveData.player, resources: result.newResources },
        shopStatus: result.shopStatus,
        inventory,
      };
    }
  });
}

// ── 渲染工具 ──────────────────────────────────────────────────────────────────

function printShopTable(items, resources, playerLevel = 1) {
  const em = t('warp.ui.dash');
  const table = new Table({
    head: [t('shop.table.name'), t('shop.table.price'), t('shop.table.stock'), t('shop.table.level')],
    colWidths: [20, 26, 8, 6],
    style: { border: ['gray'] },
  });

  for (const item of items) {
    const costStr = formatCost(item.cost);
    const canAfford = canBuy(resources, item.cost);
    const unlocked = meetsShopItemLevel(playerLevel, item);
    const needLv = item.minPlayerLevel && item.minPlayerLevel > 1 ? item.minPlayerLevel : em;
    const lvCol = unlocked
      ? chalk.gray(needLv)
      : chalk.red(t('shop.table.ge', { lv: item.minPlayerLevel || 1 }));
    table.push([
      `${item.icon} ${item.name}`,
      unlocked ? (canAfford ? chalk.yellow(costStr) : chalk.red(costStr)) : chalk.gray(costStr),
      chalk.green(t('shop.inf')),
      lvCol,
    ]);
  }
  console.log(table.toString());
}

function printMysteryTable(items, resources, playerLevel = 1) {
  const table = new Table({
    head: [t('shop.table.name'), t('shop.table.discountPrice'), t('shop.table.discount'), t('shop.table.status')],
    colWidths: [22, 16, 10, 10],
    style: { border: ['gray'] },
  });

  for (const item of items) {
    const costStr = `💰 ${item.cost.gold}`;
    const canAfford = canBuy(resources, item.cost);
    const discStr = chalk.green(`-${item.discountPct}%`);
    const unlocked = meetsShopItemLevel(playerLevel, item);
    const status = item.purchased
      ? chalk.gray(t('shop.sold'))
      : !unlocked
        ? chalk.red(t('shop.status.needLvShort', { lv: item.minPlayerLevel }))
        : canAfford ? chalk.green(t('shop.status.canBuy')) : chalk.red(t('shop.status.insufficient'));
    table.push([
      `${item.icon} ${item.name}`,
      item.purchased ? chalk.gray(costStr) : canAfford ? chalk.yellow(costStr) : chalk.red(costStr),
      discStr,
      status,
    ]);
  }
  console.log(table.toString());
}

function buildItemLabel(item, resources, playerLevel = 1) {
  const costStr = formatCost(item.cost);
  const affordable = canBuy(resources, item.cost);
  const unlocked = meetsShopItemLevel(playerLevel, item);
  const costDisplay = unlocked ? (affordable ? chalk.yellow(costStr) : chalk.red(costStr)) : chalk.gray(costStr);
  const lock = unlocked ? '' : chalk.red(t('shop.lockBracket', { lv: item.minPlayerLevel }));
  return `${item.icon} ${item.name}  ${costDisplay}${lock}`;
}

function buildMysteryLabel(item, resources, playerLevel = 1) {
  if (item.purchased) return chalk.gray(`${item.icon} ${item.name}${t('shop.soldTag')}`);
  const costStr = `💰 ${item.cost.gold}`;
  const affordable = canBuy(resources, item.cost);
  const unlocked = meetsShopItemLevel(playerLevel, item);
  const costDisplay = unlocked ? (affordable ? chalk.yellow(costStr) : chalk.red(costStr)) : chalk.gray(costStr);
  const lock = unlocked ? '' : chalk.red(t('shop.lockBracket', { lv: item.minPlayerLevel }));
  return `${item.icon} ${item.name}  ${costDisplay}  ${chalk.green(`-${item.discountPct}%`)}${lock}`;
}

function formatCost(cost) {
  const parts = [];
  if (cost.gold)         parts.push(`💰 ${cost.gold}`);
  if (cost.crystals)     parts.push(`💎 ${cost.crystals}`);
  if (cost.bossTokens)   parts.push(`🎫 ${cost.bossTokens}`);
  if (cost.lightConeCores) parts.push(`🌟 ${cost.lightConeCores}`);
  return parts.join(' + ');
}

function canBuy(resources, cost) {
  return Object.entries(cost).every(([k, v]) => (resources[k] || 0) >= v);
}

async function pressEnterToContinue() {
  await inquirer.prompt([{
    type: 'input',
    name: '_',
    message: chalk.gray(t('common.pressEnter')),
  }]);
}
