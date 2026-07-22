/**
 * 宠物信息菜单主入口
 * 子模块：petMenuActions / petMenuAdvanced / petMenuBonds
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { printPetCard, printResources } from '../display.js';
import { showRelicMenu } from '../../ui/relicMenu.js';
import { showLightConeMenu } from '../../ui/lightConeMenu.js';
import { showPetListMenu } from './petListMenu.js';
import { showPetDexMenu } from './petDexMenu.js';
import { showBuildMenu } from './buildMenu.js';
import { showTeamMenu } from './teamMenu.js';
import { getPetTitles } from '../../services/CollectionService.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, promptActionMenu, withPromptSaveContext } from '../menuUtils.js';
import { handleFeed, handleTrain } from './petMenuActions.js';
import { handleEvolve, handleBreakthrough } from './petMenuAdvanced.js';
import { showBonds } from './petMenuBonds.js';
import { promptTargetPetForBuild } from '../petTargetPicker.js';
import { t } from '../../i18n/index.js';

export async function showPetMenu(saveData) {
  return withPromptSaveContext(() => saveData, async () => {
    let targetPetId = saveData.activePetId;

    while (true) {
      const pickedPetId = await promptTargetPetForBuild(saveData, chalk.bold(t('pet.selectManage')));
      if (isMainMenuSignal(pickedPetId)) return MAIN_MENU_SIGNAL;
      if (!pickedPetId) return saveData;
      targetPetId = pickedPetId;

      while (true) {
        const pet = saveData.pets.find(p => p.id === targetPetId);
        if (!pet) break;

        console.log(chalk.bold.cyan(`\n${t('title.pet')}`));
        printPetCard(pet, { showAscii: false });

        const titles = getPetTitles(pet);
        if (titles.length > 0) {
          console.log(chalk.yellow(`  ${t('pet.titles', { titles: titles.map(ti => `[${ti}]`).join(' ') })}`));
        }
        console.log();
        printResources(saveData.player.resources);
        console.log();

        const action = await promptActionMenu(t('common.selectAction'), [
          { name: t('pet.switchTarget'), value: 'switch_target' },
          { name: t('pet.feed'), value: 'feed' },
          { name: t('pet.train'), value: 'train' },
          { name: t('pet.evolve'), value: 'evolve' },
          { name: t('pet.relic'), value: 'relic' },
          { name: t('pet.lc'), value: 'lc' },
          { name: t('pet.trace'), value: 'trace' },
          { name: t('pet.breakthrough'), value: 'breakthrough' },
          { name: t('pet.bonds'), value: 'bonds' },
          new inquirer.Separator(chalk.gray(t('pet.multiUnit'))),
          { name: t('pet.teamManage'), value: 'team' },
          { name: `${t('pet.list')}  ${chalk.gray(t('pet.listSub', { count: saveData.pets.length }))}`, value: 'list' },
          { name: t('pet.dex'), value: 'dex' },
        ]);

        if (isMainMenuSignal(action)) return MAIN_MENU_SIGNAL;
        if (action === 'back') return saveData;
        if (action === 'switch_target') break;

        if (action === 'feed') saveData = await handleFeed(saveData, pet);
        else if (action === 'train') saveData = await handleTrain(saveData, pet);
        else if (action === 'evolve') saveData = await handleEvolve(saveData, pet);
        else if (action === 'relic') {
          saveData = await showRelicMenu(saveData, { targetPetId });
          if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;
        } else if (action === 'lc') {
          saveData = await showLightConeMenu(saveData, { targetPetId });
          if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;
        } else if (action === 'trace') {
          saveData = await showBuildMenu(saveData, { targetPetId });
          if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;
        } else if (action === 'breakthrough') {
          saveData = await handleBreakthrough(saveData, pet);
          if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;
        } else if (action === 'bonds') {
          showBonds(saveData);
        } else if (action === 'team') {
          saveData = await showTeamMenu(saveData);
          if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;
          break;
        } else if (action === 'list') {
          saveData = await showPetListMenu(saveData);
          if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;
          break;
        } else if (action === 'dex') {
          saveData = await showPetDexMenu(saveData);
          if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;
        }

        const { cont } = await inquirer.prompt([{
          type: 'confirm', name: 'cont', message: t('pet.continueManage'), default: false,
        }]);

        if (!cont) break;
      }
    }
  });
}
