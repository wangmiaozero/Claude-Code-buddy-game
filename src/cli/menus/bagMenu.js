/**
 * 背包主菜单
 * 子模块：bagUtils / bagRelicMenu / bagLightConeMenu
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import boxen from 'boxen';
import { printSuccess, printInfo } from '../display.js';
import { ResourceService } from '../../services/ResourceService.js';
import { ChestService } from '../../services/ChestService.js';
import { MAX_STAMINA, MAX_STAMINA_OVERFLOW } from '../../config/game.config.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, promptActionMenu, withPromptSaveContext } from '../menuUtils.js';
import { t } from '../../i18n/index.js';
import { printChestRewards } from './bagUtils.js';
import { showRelicBag } from './bagRelicMenu.js';
import { showLightConeBag } from './bagLightConeMenu.js';
import { showEquipmentMenu } from '../../ui/EquipmentMenu.js';

export async function showBagMenu(saveData) {
  return withPromptSaveContext(() => saveData, async () => {
    while (true) {
      const r = saveData.player.resources;
      const stamina = r.stamina || 0;
      const staminaDisplay = stamina > MAX_STAMINA
        ? chalk.yellow(`${stamina}`) + chalk.gray(`/${MAX_STAMINA} (${t('bag.overflow')})`)
        : chalk.blue(`${stamina}`) + chalk.gray(`/${MAX_STAMINA}`);
      const relicCount = saveData.inventory?.relics?.length || 0;
      const lightConeCount = saveData.inventory?.lightCones?.length || 0;

      console.log(chalk.bold.cyan(`\n${t('title.bag')}`));
      console.log(boxen(
        [
          `💰 ${t('bag.gold')}：${chalk.yellow(r.gold || 0)}`,
          `🍖 ${t('bag.food')}：${chalk.green(r.food || 0)}`,
          `📋 ${t('bag.trainingTickets')}：${chalk.cyan(r.trainingTickets || 0)}`,
          `⚡ ${t('bag.stamina')}：${staminaDisplay}`,
          `💎 ${t('bag.crystals')}：${chalk.magenta(r.crystals || 0)}`,
          `🪨 ${t('bag.evolutionStones')}：${chalk.blue(r.evolutionStones || 0)}`,
          `📚 ${t('bag.skillBooks')}：${chalk.cyan(r.skillBooks || 0)}`,
          `📘 ${t('bag.travelerGuides')}：${chalk.cyan(r.travelerGuides || 0)}`,
          `🧪 ${t('bag.characterMaterials')}：${chalk.cyan(r.characterMaterials || 0)}`,
          `✨ ${t('bag.mythicFragments')}：${chalk.red(r.mythicFragments || 0)}`,
          `🎫 ${t('bag.bossTokens')}：${chalk.yellow(r.bossTokens || 0)}`,
          `🌟 ${t('bag.lightConeCores')}：${chalk.magenta(r.lightConeCores || 0)}`,
          `🐉 ${t('bag.divineSigils')}：${chalk.yellow(r.divineSigils || 0)}`,
          `📦 ${t('bag.chests')}：${chalk.yellow(r.chests || 0)}`,
          `🧪 ${t('bag.potions')}：${chalk.green(r.potions || 0)}`,
          `🔩 ${t('bag.relicDust')}：${chalk.cyan(r.relicDust || 0)}`,
          `💠 ${t('bag.relics')}：${chalk.yellow(t('bag.relicCount', { n: relicCount }))}`,
          `🌠 ${t('bag.lightCones')}：${chalk.magenta(t('bag.lcCount', { n: lightConeCount }))}`,
        ].join('\n'),
        { padding: 1, borderColor: 'cyan', borderStyle: 'round', title: t('bag.titleBox') }
      ));

      const choices = [];
      if ((r.potions || 0) > 0) {
        choices.push({ name: `🧪 ${t('bag.usePotion')}  ${chalk.gray(t('bag.potionHint', { n: r.potions, max: MAX_STAMINA_OVERFLOW }))}`, value: 'use_potion' });
      }
      if ((r.chests || 0) > 0) {
        choices.push({ name: `📦 ${t('bag.openChest')}  ${chalk.gray(t('bag.chestHint', { n: r.chests }))}`, value: 'open_chest' });
      }
      choices.push(
        { name: `📦 ${t('bag.equipBuild')}  ${chalk.gray(t('bag.equipBuildSub'))}`, value: 'equip_build' },
        { name: `💠 ${t('bag.viewRelic')}  ${chalk.gray(t('bag.relicCount', { n: relicCount }))}`, value: 'relics' },
        { name: `🌠 ${t('bag.viewLc')}  ${chalk.gray(t('bag.lcCount', { n: lightConeCount }))}`, value: 'light_cones' },
      );

      const action = await promptActionMenu(t('common.selectAction'), choices);
      if (isMainMenuSignal(action)) return MAIN_MENU_SIGNAL;
      if (action === 'back') return saveData;
      if (action === 'use_potion') saveData = await handleUsePotion(saveData);
      if (action === 'open_chest') saveData = await handleOpenChest(saveData);
      if (action === 'equip_build') {
        saveData = await showEquipmentMenu(saveData);
        if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;
      }
      if (action === 'relics') {
        saveData = await showRelicBag(saveData);
        if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;
      }
      if (action === 'light_cones') {
        saveData = await showLightConeBag(saveData);
        if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;
      }
    }
  });
}

async function handleUsePotion(saveData) {
  const r = saveData.player.resources;
  const current = r.stamina || 0;
  const potions = r.potions || 0;
  if (potions <= 0) { printInfo(t('bag.noPotion')); return saveData; }
  if (current >= MAX_STAMINA_OVERFLOW) { printInfo(t('bag.staminaCap', { max: MAX_STAMINA_OVERFLOW })); return saveData; }

  const maxUsable = Math.min(potions, Math.ceil((MAX_STAMINA_OVERFLOW - current) / 10));
  const { count } = await inquirer.prompt([{
    type: 'list', name: 'count',
    message: t('bag.useHowMany', { cur: current, nrm: MAX_STAMINA, p: potions }),
    choices: [
      { name: t('bag.p1'), value: 1 },
      ...(maxUsable >= 3 ? [{ name: t('bag.p3'), value: 3 }] : []),
      ...(maxUsable >= 5 ? [{ name: t('bag.p5'), value: 5 }] : []),
      { name: t('bag.pAll', { n: maxUsable }), value: maxUsable },
      { name: t('bag.cancelBack'), value: 0 },
    ].filter((c, i, arr) => arr.findIndex(x => x.value === c.value) === i),
  }]);
  if (!count) return saveData;

  const { resources: newResources, used, overflow } = ResourceService.usePotion(r, count);
  printSuccess(t('bag.potionUsed', { u: used, b: current, a: newResources.stamina }));
  if (overflow > 0) printInfo(t('bag.overflowInfo', { o: overflow, n: MAX_STAMINA }));
  return { ...saveData, player: { ...saveData.player, resources: newResources } };
}

async function handleOpenChest(saveData) {
  const r = saveData.player.resources;
  const chests = r.chests || 0;
  if (chests <= 0) { printInfo(t('bag.noChest')); return saveData; }

  const choices = [
    { name: t('bag.chest1'), value: 1 },
    ...(chests >= 5 ? [{ name: t('bag.chest5'), value: 5 }] : []),
    { name: t('bag.chestAll', { n: chests }), value: chests },
    { name: t('bag.cancelBack'), value: 0 },
  ].filter((choice, index, arr) => arr.findIndex(item => item.value === choice.value) === index);

  const { count } = await inquirer.prompt([{ type: 'list', name: 'count', message: t('bag.chestOpenHow', { n: chests }), choices }]);
  if (!count) return saveData;

  const result = ChestService.open(r, count);
  if (!result.success) { printInfo(result.message); return saveData; }

  printSuccess(result.message);
  printChestRewards(result.rewards);
  return { ...saveData, player: { ...saveData.player, resources: result.newResources } };
}
