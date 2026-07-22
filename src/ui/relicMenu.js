/**
 * 遗器管理菜单主入口 + 装备方案
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { SLOT_NAMES } from '../logic/Equipment.js';
import { getEquippedRelics, calcSetBonuses } from '../logic/EquipManager.js';
import { saveLoadout, applyLoadout, deleteLoadout } from '../services/LoadoutService.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, mainMenuChoice, promptActionMenu, withPromptSaveContext } from '../cli/menuUtils.js';
import {
  handleEquipRelic, handleEnhanceRelic, handleLockRelic,
  handleDecomposeRelic, handleRecommendEquip,
} from './relicHandlers.js';
import { printEquipStats } from './equipUtils.js';
import { promptTargetPetForBuild } from '../cli/petTargetPicker.js';

export async function showRelicMenu(saveData, options = {}) {
  return withPromptSaveContext(() => saveData, async () => {
    let targetPetId = options.targetPetId;
    if (!targetPetId) {
      const pick = await promptTargetPetForBuild(saveData);
      if (pick === MAIN_MENU_SIGNAL) return MAIN_MENU_SIGNAL;
      if (pick == null) return saveData;
      targetPetId = pick;
    }

    let pet = saveData.pets.find(p => p.id === targetPetId);
    if (!pet) return saveData;

    while (true) {
      const equipped = getEquippedRelics(pet, saveData.inventory);
      const { bonuses } = calcSetBonuses(equipped);

      console.log(chalk.bold.cyan('\n── 遗器管理 ──'));
      console.log(chalk.yellow(`目标宠物：${pet.name}`));
      console.log(`已装备 ${chalk.yellow(equipped.length)}/6 件`);
      if (bonuses.length) {
        for (const b of bonuses) console.log(chalk.green(`  ✦ ${b.setName} ${b.pieces}件：${b.desc}`));
      }

      const action = await promptActionMenu('选择操作：', [
        { name: '🔄 更换遗器', value: 'equip' },
        { name: '⬆️  强化遗器', value: 'enhance' },
        { name: '🔒 锁定/解锁', value: 'lock' },
        { name: '🗑️  分解遗器', value: 'decompose' },
        { name: '🤖 推荐穿戴', value: 'recommend' },
        { name: '💾 装备方案', value: 'loadout' },
        { name: '📊 属性总览', value: 'stats' },
      ]);

      if (isMainMenuSignal(action)) return MAIN_MENU_SIGNAL;
      if (action === 'back') return saveData;
      if (action === 'equip')     saveData = await handleEquipRelic(saveData, pet);
      if (action === 'enhance')   saveData = await handleEnhanceRelic(saveData, pet);
      if (action === 'lock')      saveData = await handleLockRelic(saveData);
      if (action === 'decompose') saveData = await handleDecomposeRelic(saveData, pet);
      if (action === 'recommend') saveData = await handleRecommendEquip(saveData, pet);
      if (action === 'loadout')   saveData = await handleLoadoutMenu(saveData, pet);
      if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;
      if (action === 'stats')     printEquipStats(pet, saveData.inventory);

      const updatedPet = saveData.pets.find(p => p.id === targetPetId);
      if (updatedPet) {
        Object.assign(pet, updatedPet);
      }
    }
  });
}

async function handleLoadoutMenu(saveData, pet) {
  return withPromptSaveContext(() => saveData, async () => {
    while (true) {
      const loadouts = saveData.equipmentLoadouts || [];
      const petLoadouts = loadouts.filter(l => l.petId === pet.id);
      console.log(chalk.bold.cyan('\n── 装备方案 ──'));
      console.log(chalk.gray(`当前宠物：${pet.name}  已保存 ${petLoadouts.length} 个方案`));

      const action = await promptActionMenu('选择操作：', [
        { name: '💾 保存当前方案', value: 'save' },
        ...(petLoadouts.length > 0 ? [{ name: `📂 查看/应用方案  ${chalk.gray(`${petLoadouts.length} 个`)}`, value: 'apply' }] : []),
        ...(petLoadouts.length > 0 ? [{ name: '🗑️  删除方案', value: 'delete' }] : []),
      ]);

      if (isMainMenuSignal(action)) return MAIN_MENU_SIGNAL;
      if (action === 'back') return saveData;

      if (action === 'save') {
        const { name } = await inquirer.prompt([{
          type: 'input', name: 'name',
          message: '方案名称（留空自动命名）：',
          default: '',
        }]);
        const result = saveLoadout(pet, saveData.inventory, loadouts, name.trim() || undefined);
        console.log(chalk.green(result.message));
        saveData = { ...saveData, equipmentLoadouts: result.newLoadouts };
        continue;
      }

      if (action === 'apply') {
        const { loadoutId } = await inquirer.prompt([{
          type: 'list', name: 'loadoutId', message: '选择要应用的方案：',
          choices: [
            ...petLoadouts.map(l => {
              const relicCount = Object.values(l.relics).filter(Boolean).length;
              const lcStr = l.lightConeId ? ' + 光锥' : '';
              const dateStr = new Date(l.savedAt).toLocaleDateString('zh-CN');
              return { name: `${l.name}  ${chalk.gray(`${relicCount}件遗器${lcStr}  ${dateStr}`)}`, value: l.id };
            }),
            { name: '← 取消', value: 'cancel' },
            mainMenuChoice(),
          ],
        }]);
        if (isMainMenuSignal(loadoutId)) return MAIN_MENU_SIGNAL;
        if (loadoutId === 'cancel') continue;

        const result = applyLoadout(loadoutId, pet, saveData.inventory, saveData.pets, loadouts);
        if (!result.success) { console.log(chalk.red(result.message)); continue; }

        console.log(chalk.green(result.message));
        if (result.skipped.length > 0) {
          for (const s of result.skipped) {
            console.log(chalk.yellow(`  跳过 ${SLOT_NAMES[s.slot] || s.slot}：${s.reason}`));
          }
        }
        saveData = { ...saveData, pets: saveData.pets.map(p => p.id === pet.id ? result.updatedPet : p) };
        Object.assign(pet, result.updatedPet);
        continue;
      }

      if (action === 'delete') {
        const { loadoutId } = await inquirer.prompt([{
          type: 'list', name: 'loadoutId', message: '选择要删除的方案：',
          choices: [
            ...petLoadouts.map(l => ({ name: l.name, value: l.id })),
            { name: '← 取消', value: 'cancel' },
            mainMenuChoice(),
          ],
        }]);
        if (isMainMenuSignal(loadoutId)) return MAIN_MENU_SIGNAL;
        if (loadoutId === 'cancel') continue;

        const result = deleteLoadout(loadoutId, loadouts);
        if (result.success) {
          console.log(chalk.green(result.message));
          saveData = { ...saveData, equipmentLoadouts: result.newLoadouts };
        }
      }
    }
  });
}
