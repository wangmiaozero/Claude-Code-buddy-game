/**
 * 光锥管理菜单：更换 / 强化 / 叠影 / 铸造 / 兑换
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import {
  LC_TEMPLATES, getLCPassiveDesc, superimposeLC, calcLCEnhancedStats,
} from '../logic/Equipment.js';
import { handleEnhanceLightCone } from './lightConeEnhanceMenu.js';
import { equipLightCone, unequipLightCone } from '../logic/EquipManager.js';
import {
  listExchangeableLightCones, getExchangeCost, exchangeLightCone,
  forgeRandomLightCone, LIGHT_CONE_RANDOM_FORGE_COST,
} from '../services/LightConeForgeService.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, mainMenuChoice, promptActionMenu, withPromptSaveContext } from '../cli/menuUtils.js';
import { colorStars } from './equipUtils.js';
import { findLightConeOccupantName, formatEquipmentOccupantLabel } from '../utils/equipmentOccupant.js';
import { promptTargetPetForBuild } from '../cli/petTargetPicker.js';
import { t } from '../i18n/index.js';

export async function showLightConeMenu(saveData, options = {}) {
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
      const curLcId = pet.equippedLightCone;
      const curLc = curLcId ? saveData.inventory?.lightCones?.find(l => l.id === curLcId) : null;

      console.log(chalk.bold.cyan(`\n${t('lc.title')}`));
      console.log(chalk.yellow(t('lc.target', { name: pet.name })));
      if (curLc) {
        const enhanced = calcLCEnhancedStats(curLc);
        const enhLv = curLc.level ?? curLc.enhanceLevel ?? 1;
        console.log(`${t('lc.current')}${colorStars(curLc.stars)} ${chalk.bold(curLc.name)}  ${t('lc.superimposeLevel', { n: curLc.superimposition })}  ${t('lc.levelShort', { n: enhLv })}`);
        console.log(chalk.gray(t('lc.statLine', { hp: enhanced.hp, atk: enhanced.atk, def: enhanced.def })));
        console.log(chalk.gray(t('lc.passive', { desc: getLCPassiveDesc(curLc) })));
      } else {
        console.log(chalk.gray(t('lc.noneEquipped')));
      }
      console.log(chalk.gray(t('lc.resourceLine', { cores: saveData.player.resources.lightConeCores || 0, dust: saveData.player.resources.relicDust || 0 })));

      const action = await promptActionMenu(t('common.selectAction'), [
        { name: t('lc.change'), value: 'equip' },
        { name: t('lc.enhance'), value: 'enhance_lc' },
        { name: t('lc.superimpose'), value: 'superimpose' },
        { name: `${t('lc.randomForge')}  ${chalk.gray(t('lc.randomForgeCost', { n: LIGHT_CONE_RANDOM_FORGE_COST }))}`, value: 'forge_random' },
        { name: t('lc.exchange'), value: 'exchange' },
      ]);

      if (isMainMenuSignal(action)) return MAIN_MENU_SIGNAL;
      if (action === 'back') return saveData;
      if (action === 'equip')        saveData = await handleEquipLC(saveData, pet);
      if (action === 'enhance_lc')   saveData = await handleEnhanceLightCone(saveData);
      if (action === 'superimpose')  saveData = await handleSuperimpose(saveData);
      if (action === 'forge_random') saveData = await handleForgeRandomLC(saveData);
      if (action === 'exchange')     saveData = await handleExchangeLC(saveData);
      if (isMainMenuSignal(saveData)) return MAIN_MENU_SIGNAL;

      pet = saveData.pets.find(p => p.id === targetPetId);
      if (!pet) return saveData;
    }
  });
}

async function handleEquipLC(saveData, pet) {
  const lcs = saveData.inventory?.lightCones || [];
  if (!lcs.length) { console.log(chalk.yellow(t('lc.noneInBag'))); return saveData; }

  const { lcId } = await inquirer.prompt([{
    type: 'list', name: 'lcId', message: t('lc.choose'),
    choices: [
      ...lcs.map(lc => {
        const equipped = lc.id === pet.equippedLightCone ? chalk.green(t('lc.equippedTag')) : '';
        const wearer = findLightConeOccupantName(lc.id, saveData.pets || []);
        const occ = !equipped && wearer ? chalk.yellow(` ${formatEquipmentOccupantLabel(wearer)}`) : '';
        return { name: `${colorStars(lc.stars)} ${lc.name}  ${t('lc.superimposeLevel', { n: lc.superimposition })}${equipped}${occ}`, value: lc.id };
      }),
      { name: t('common.cancel'), value: 'cancel' },
      mainMenuChoice(),
    ],
  }]);
  if (isMainMenuSignal(lcId)) return MAIN_MENU_SIGNAL;
  if (lcId === 'cancel') return saveData;

  const lc = lcs.find(l => l.id === lcId);
  console.log(chalk.bold(`\n${colorStars(lc.stars)} ${lc.name}`));
  console.log(`  HP +${lc.baseHp}  ATK +${lc.baseAtk}  DEF +${lc.baseDef}`);
  console.log(chalk.magenta(t('lc.passive', { desc: getLCPassiveDesc(lc) })));

  const occupants = saveData.pets.filter(p => p.id !== pet.id && p.equippedLightCone === lcId);
  const message = occupants.length
    ? t('lc.confirmTransfer', { names: occupants.map(p => p.name).join(', ') })
    : t('lc.confirmEquip');
  const { confirm } = await inquirer.prompt([{ type:'confirm', name:'confirm', message, default:occupants.length === 0 }]);
  if (!confirm) return saveData;

  const result = equipLightCone(pet, lcId, saveData.inventory);
  if (!result.success) { console.log(chalk.red(result.message)); return saveData; }
  console.log(chalk.green(t('lc.equipSuccess')));
  return {
    ...saveData,
    pets: saveData.pets.map(p => {
      if (p.id === pet.id) return result.updatedPet;
      if (p.equippedLightCone === lcId) return unequipLightCone(p).updatedPet;
      return p;
    }),
  };
}

async function handleSuperimpose(saveData) {
  const lcs = saveData.inventory?.lightCones || [];
  if (!lcs.length) { console.log(chalk.yellow('背包中没有光锥')); return saveData; }

  const { baseId } = await inquirer.prompt([{
    type: 'list', name: 'baseId', message: '选择要叠影的光锥：',
    choices: [
      ...lcs.filter(l => l.superimposition < 5).map(l => ({
        name: `${colorStars(l.stars)} ${l.name}  叠影${l.superimposition}→${l.superimposition+1}阶`,
        value: l.id,
      })),
      { name: '← 取消', value: 'cancel' },
      mainMenuChoice(),
    ],
  }]);
  if (isMainMenuSignal(baseId)) return MAIN_MENU_SIGNAL;
  if (baseId === 'cancel') return saveData;

  const base = lcs.find(l => l.id === baseId);
  const equippedIds = new Set(saveData.pets.map(p => p.equippedLightCone).filter(Boolean));
  const sameTemplate = lcs.filter(l =>
    l.id !== baseId && l.templateId === base.templateId && !l.locked && !equippedIds.has(l.id));
  if (!sameTemplate.length) { console.log(chalk.yellow(t('lc.noSpareCopy', { name: base.name }))); return saveData; }

  const { confirm } = await inquirer.prompt([{
    type: 'confirm', name: 'confirm',
    message: `消耗一个「${base.name}」进行叠影（${base.superimposition}→${base.superimposition+1}阶）？`,
    default: true,
  }]);
  if (!confirm) return saveData;

  const consumeId = sameTemplate[0].id;
  const upgraded = superimposeLC(base);
  console.log(chalk.green(`叠影成功！${base.name} 升至 ${upgraded.superimposition} 阶`));
  console.log(chalk.magenta(`  被动：${getLCPassiveDesc(upgraded)}`));

  return {
    ...saveData,
    inventory: {
      ...saveData.inventory,
      lightCones: saveData.inventory.lightCones
        .filter(l => l.id !== consumeId)
        .map(l => l.id === baseId ? upgraded : l),
    },
  };
}

async function handleForgeRandomLC(saveData) {
  const { confirm } = await inquirer.prompt([{
    type: 'confirm', name: 'confirm',
    message: `消耗 ${LIGHT_CONE_RANDOM_FORGE_COST} 个光锥核心随机铸造一把光锥？`,
    default: true,
  }]);
  if (!confirm) return saveData;

  const result = forgeRandomLightCone(saveData.player.resources);
  if (!result.success) { console.log(chalk.yellow(result.message)); return saveData; }

  console.log(chalk.green(result.message));
  console.log(chalk.magenta(`  ${colorStars(result.lightCone.stars)} ${result.lightCone.name}`));
  console.log(chalk.gray(`  被动：${getLCPassiveDesc(result.lightCone)}`));

  return {
    ...saveData,
    player: { ...saveData.player, resources: result.newResources },
    inventory: { ...saveData.inventory, lightCones: [...saveData.inventory.lightCones, result.lightCone] },
  };
}

async function handleExchangeLC(saveData) {
  const templates = listExchangeableLightCones();
  const { templateId } = await inquirer.prompt([{
    type: 'list', name: 'templateId', message: '选择要兑换的光锥：',
    choices: [
      ...templates.map(template => ({
        name: `${colorStars(template.stars)} ${template.name}  ${chalk.gray(`消耗 ${getExchangeCost(template.id)} 光锥核心`)}`,
        value: template.id,
      })),
      { name: '← 取消', value: 'cancel' },
      mainMenuChoice(),
    ],
  }]);
  if (isMainMenuSignal(templateId)) return MAIN_MENU_SIGNAL;
  if (templateId === 'cancel') return saveData;

  const template = LC_TEMPLATES[templateId];
  console.log(chalk.bold(`\n${colorStars(template.stars)} ${template.name}`));
  console.log(`  HP +${template.baseHp}  ATK +${template.baseAtk}  DEF +${template.baseDef}`);
  console.log(chalk.magenta(`  被动：${template.passive.desc(1)}`));

  const { confirm } = await inquirer.prompt([{
    type: 'confirm', name: 'confirm',
    message: `确认消耗 ${getExchangeCost(templateId)} 个光锥核心兑换？`,
    default: true,
  }]);
  if (!confirm) return saveData;

  const result = exchangeLightCone(templateId, saveData.player.resources);
  if (!result.success) { console.log(chalk.yellow(result.message)); return saveData; }

  console.log(chalk.green(result.message));
  return {
    ...saveData,
    player: { ...saveData.player, resources: result.newResources },
    inventory: { ...saveData.inventory, lightCones: [...saveData.inventory.lightCones, result.lightCone] },
  };
}
