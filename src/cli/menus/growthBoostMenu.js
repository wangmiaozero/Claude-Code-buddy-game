/**
 * 养成加速：开拓者 / 宠物 经验书批量升级
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { calcPlayerLevelFromTotalExp } from '../../core/playerExperience.js';
import { calcLevelFromExpForPet } from '../../core/experience.js';
import {
  applyPlayerGrowthMode,
  applyPetGrowthMode,
  EXP_PER_TRAVELER_GUIDE,
  EXP_PER_CHARACTER_MATERIAL,
} from '../../services/BulkGrowthService.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, promptActionMenu, withPromptSaveContext } from '../menuUtils.js';
import { promptTargetPetForBuild } from '../petTargetPicker.js';
import { t } from '../../i18n/index.js';

async function pressEnter() {
  await inquirer.prompt([{ type: 'input', name: '_', message: chalk.gray(t('common.pressEnter')) }]);
}

export async function showGrowthBoostMenu(saveData) {
  return withPromptSaveContext(() => saveData, async () => {
    while (true) {
      const r = saveData.player.resources || {};
      console.log(chalk.bold.cyan(`\n${t('title.growth')}`));
      console.log(chalk.gray(
        `漫游指南×${r.travelerGuides || 0}（每本 +${EXP_PER_TRAVELER_GUIDE} 开拓者累计经验）  ` +
        `凝缩以太×${r.characterMaterials || 0}（每份 +${EXP_PER_CHARACTER_MATERIAL} 角色累计经验）`,
      ));

      const section = await promptActionMenu('选择：', [
        { name: '🧭 开拓者等级（漫游指南）', value: 'player' },
        { name: '🐾 宠物/角色等级（凝缩以太）', value: 'pet' },
      ]);
      if (isMainMenuSignal(section)) return MAIN_MENU_SIGNAL;
      if (section === 'back') return saveData;

      if (section === 'player') {
        const pl = calcPlayerLevelFromTotalExp(saveData.player.playerTotalExp || 0);
        console.log(chalk.yellow(`当前开拓者 Lv.${pl.level}  累计经验 ${saveData.player.playerTotalExp || 0}`));
        const mode = await promptActionMenu('升级方式：', [
          { name: '升 1 级', value: 'plus1' },
          { name: '升 10 级（或到满级）', value: 'plus10' },
          { name: '用尽漫游指南升到当前可达最高', value: 'materialCap' },
          { name: '一键拉满 Lv.80（仅消耗必要本数）', value: 'maxLevel' },
        ]);
        if (isMainMenuSignal(mode)) return MAIN_MENU_SIGNAL;
        if (mode === 'back') continue;
        const res = applyPlayerGrowthMode(saveData.player, saveData.player.resources, mode);
        if (res.usedGuides <= 0) {
          console.log(chalk.yellow('未消耗漫游指南（材料不足或已达上限）'));
        } else {
          console.log(chalk.green(`消耗漫游指南 ×${res.usedGuides}，开拓者经验 +${res.gainedExp}`));
          const after = calcPlayerLevelFromTotalExp(res.player.playerTotalExp || 0);
          console.log(chalk.cyan(`开拓者 Lv.${after.level}  累计经验 ${res.player.playerTotalExp}`));
        }
        saveData = {
          ...saveData,
          player: { ...saveData.player, ...res.player, resources: res.resources },
        };
        await pressEnter();
        continue;
      }

      if (section === 'pet') {
        const pick = await promptTargetPetForBuild(saveData);
        if (pick === MAIN_MENU_SIGNAL) return MAIN_MENU_SIGNAL;
        if (pick == null) continue;
        let pet = saveData.pets.find(p => p.id === pick);
        const before = calcLevelFromExpForPet(pet);
        console.log(chalk.yellow(`当前 ${pet.name} Lv.${before.level}  累计经验 ${pet.totalExp || 0}`));
        const mode = await promptActionMenu('升级方式：', [
          { name: '升 1 级', value: 'plus1' },
          { name: '升 10 级', value: 'plus10' },
          { name: '用尽凝缩以太（自动晋阶，可溢出累计经验）', value: 'materialCap' },
          { name: '一键拉满 Lv.80（自动晋阶，不浪费多余以太）', value: 'maxLevel' },
        ]);
        if (isMainMenuSignal(mode)) return MAIN_MENU_SIGNAL;
        if (mode === 'back') continue;
        const res = applyPetGrowthMode(pet, saveData.player.resources, mode);
        if (res.message) console.log(chalk.yellow(res.message));
        if (res.usedMats <= 0) {
          if (!res.message) console.log(chalk.yellow('未消耗凝缩以太'));
        } else {
          const after = calcLevelFromExpForPet(res.pet);
          console.log(chalk.green(`消耗凝缩以太 ×${res.usedMats}`));
          console.log(chalk.cyan(`${pet.name} Lv.${before.level} → Lv.${after.level}  累计经验 ${res.pet.totalExp}`));
        }
        saveData = {
          ...saveData,
          player: { ...saveData.player, resources: res.resources },
          pets: saveData.pets.map(p => (p.id === pet.id ? res.pet : p)),
        };
        await pressEnter();
        continue;
      }
    }
  });
}
