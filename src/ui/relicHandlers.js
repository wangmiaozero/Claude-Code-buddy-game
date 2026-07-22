/**
 * 遗器操作处理器：换装 / 强化 / 锁定 / 分解 / 推荐穿戴
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { RELIC_SLOTS, SLOT_NAMES, getRelicSetName } from '../logic/Equipment.js';
import { enhanceRelic } from '../logic/Equipment.js';
import { equipRelic } from '../logic/EquipManager.js';
import { decomposeRelic, calcEnhanceCost, checkEnhanceCost, recommendEquipment, detectPetRole } from '../services/RelicService.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, mainMenuChoice } from '../cli/menuUtils.js';
import { colorStars, fmtRelic, sortRelicChoices, printRelicDetail, printRelicCompare } from './equipUtils.js';
import {
  buildEquipRelicChoices,
  findRelicOccupant,
  getEnhanceableEquippedRelics,
  previewDecomposeReward,
} from './relicHandlersHelpers.js';

export async function handleEquipRelic(saveData, pet) {
  const { slot } = await inquirer.prompt([{
    type: 'list', name: 'slot', message: '选择部位：',
    choices: [
      ...RELIC_SLOTS.map(s => {
        const curId = pet.equippedRelics?.[s];
        const cur = curId ? saveData.inventory.relics.find(r => r.id === curId) : null;
        const curStr = cur ? chalk.gray(` (当前: ${getRelicSetName(cur.setId)} Lv.${cur.level})`) : chalk.gray(' (空)');
        return { name: `${SLOT_NAMES[s]}${curStr}`, value: s };
      }),
      { name: '← 返回', value: 'back' },
      mainMenuChoice(),
    ],
  }]);
  if (isMainMenuSignal(slot)) return MAIN_MENU_SIGNAL;
  if (slot === 'back') return saveData;

  const curId = pet.equippedRelics?.[slot];
  const current = curId ? saveData.inventory.relics.find(r => r.id === curId) : null;
  const candidates = sortRelicChoices(
    (saveData.inventory?.relics || []).filter(r => r.slot === slot), curId
  );
  if (!candidates.length) { console.log(chalk.yellow('背包中没有该部位的遗器')); return saveData; }

  const { relicId } = await inquirer.prompt([{
    type: 'list', name: 'relicId', message: '选择遗器（↑↓ 预览）：',
    choices: [
      ...buildEquipRelicChoices(candidates, curId, saveData.pets, pet.id),
      { name: '← 取消', value: 'cancel' },
      mainMenuChoice(),
    ],
  }]);
  if (isMainMenuSignal(relicId)) return MAIN_MENU_SIGNAL;
  if (relicId === 'cancel') return saveData;

  const candidate = candidates.find(r => r.id === relicId);
  printRelicCompare(current, candidate);

  const occupant = findRelicOccupant(saveData.pets, relicId, pet.id);
  if (occupant) {
    console.log(chalk.yellow(`\n⚠️  该遗器已装备在「${occupant.name}」身上`));
    const { forceEquip } = await inquirer.prompt([{
      type: 'confirm', name: 'forceEquip',
      message: `从「${occupant.name}」身上卸下并装备给当前宠物？`,
      default: false,
    }]);
    if (!forceEquip) return saveData;
    const updatedOther = {
      ...occupant,
      equippedRelics: { ...occupant.equippedRelics, [candidate.slot]: null },
      equippedRelicRefs: { ...(occupant.equippedRelicRefs || {}), [candidate.slot]: null },
    };
    const result = equipRelic(pet, relicId, saveData.inventory);
    if (!result.success) { console.log(chalk.red(result.message)); return saveData; }
    return {
      ...saveData,
      pets: saveData.pets.map(p => {
        if (p.id === pet.id) return result.updatedPet;
        if (p.id === occupant.id) return updatedOther;
        return p;
      }),
    };
  }

  const { confirm } = await inquirer.prompt([{ type:'confirm', name:'confirm', message:'确认装备？', default:true }]);
  if (!confirm) return saveData;

  const result = equipRelic(pet, relicId, saveData.inventory);
  if (!result.success) { console.log(chalk.red(result.message)); return saveData; }
  return { ...saveData, pets: saveData.pets.map(p => p.id === pet.id ? result.updatedPet : p) };
}

export async function handleEnhanceRelic(saveData, pet) {
  const equippedRelics = getEnhanceableEquippedRelics(pet, saveData.inventory);
  if (!equippedRelics.length) {
    console.log(chalk.yellow('当前宠物没有可强化的已装备遗器'));
    return saveData;
  }

  const { relicId } = await inquirer.prompt([{
    type: 'list', name: 'relicId', message: '选择要强化的遗器：',
    choices: [
      ...equippedRelics.map(r => ({ name: fmtRelic(r, true), value: r.id })),
      { name: '← 取消', value: 'cancel' },
      mainMenuChoice(),
    ],
  }]);
  if (isMainMenuSignal(relicId)) return MAIN_MENU_SIGNAL;
  if (relicId === 'cancel') return saveData;

  const relic = equippedRelics.find(r => r.id === relicId);
  const petRole = detectPetRole(pet);
  printRelicDetail(relic, petRole);
  const targets = [];
  for (let lv = relic.level + 3; lv <= 15; lv += 3) targets.push(lv);
  if (!targets.length) { console.log(chalk.yellow('已达最高等级')); return saveData; }

  const resources = saveData.player.resources;
  const dust = resources.relicDust || 0;
  const gold = resources.gold || 0;

  const { targetLevel } = await inquirer.prompt([{
    type: 'list', name: 'targetLevel', message: `强化到几级？（当前 ${relic.level}）`,
    choices: [
      ...targets.map(lv => {
        const cost = calcEnhanceCost(relic, lv);
        const canAfford = dust >= cost.relicDust && gold >= cost.gold;
        const costStr = canAfford
          ? chalk.gray(`消耗 尘埃×${cost.relicDust} 金币×${cost.gold}`)
          : chalk.red(`需要 尘埃×${cost.relicDust}(有${dust}) 金币×${cost.gold}(有${gold})`);
        return { name: `+${lv}  ${costStr}`, value: lv };
      }),
      { name: '← 取消', value: 0 },
      mainMenuChoice(),
    ],
  }]);
  if (isMainMenuSignal(targetLevel)) return MAIN_MENU_SIGNAL;
  if (!targetLevel) return saveData;

  const { cost, hasEnough } = checkEnhanceCost(relic, targetLevel, resources);
  if (!hasEnough) {
    console.log(chalk.red(`资源不足！需要 遗器尘埃 ×${cost.relicDust}，金币 ×${cost.gold}`));
    console.log(chalk.gray('提示：分解遗器可获得遗器尘埃'));
    return saveData;
  }

  const enhanced = enhanceRelic(relic, targetLevel);
  const newResources = { ...resources, relicDust: dust - cost.relicDust, gold: gold - cost.gold };
  console.log(chalk.green(`\n强化完成！Lv.${relic.level} → Lv.${enhanced.level}`));
  console.log(chalk.gray(`消耗：遗器尘埃 ×${cost.relicDust}，金币 ×${cost.gold}`));
  printRelicDetail(enhanced);

  return {
    ...saveData,
    player: { ...saveData.player, resources: newResources },
    inventory: { ...saveData.inventory, relics: saveData.inventory.relics.map(r => r.id === relicId ? enhanced : r) },
  };
}

export async function handleLockRelic(saveData) {
  const relics = saveData.inventory?.relics || [];
  if (!relics.length) { console.log(chalk.yellow('背包中没有遗器')); return saveData; }

  const { relicId } = await inquirer.prompt([{
    type: 'list', name: 'relicId', message: '选择遗器：',
    choices: [
      ...relics.map(r => ({ name: fmtRelic(r), value: r.id })),
      { name: '← 取消', value: 'cancel' },
      mainMenuChoice(),
    ],
  }]);
  if (isMainMenuSignal(relicId)) return MAIN_MENU_SIGNAL;
  if (relicId === 'cancel') return saveData;

  return {
    ...saveData,
    inventory: {
      ...saveData.inventory,
      relics: saveData.inventory.relics.map(r => r.id === relicId ? { ...r, locked: !r.locked } : r),
    },
  };
}

export async function handleDecomposeRelic(saveData, pet) {
  const relics = (saveData.inventory?.relics || []).filter(r => {
    if (r.locked) return false;
    return !saveData.pets.some(p => Object.values(p.equippedRelics || {}).includes(r.id));
  });
  if (!relics.length) {
    console.log(chalk.yellow('没有可分解的遗器（已锁定或已装备的遗器不可分解）'));
    return saveData;
  }

  const { relicId } = await inquirer.prompt([{
    type: 'list', name: 'relicId', message: '选择要分解的遗器：',
    choices: [
      ...relics.map(r => {
        const { relicDust, gold } = previewDecomposeReward(r);
        return { name: `${fmtRelic(r)}  ${chalk.gray(`→ 尘埃×${relicDust} 金币×${gold}`)}`, value: r.id };
      }),
      { name: '← 取消', value: 'cancel' },
      mainMenuChoice(),
    ],
    pageSize: 12,
  }]);
  if (isMainMenuSignal(relicId)) return MAIN_MENU_SIGNAL;
  if (relicId === 'cancel') return saveData;

  const relic = relics.find(r => r.id === relicId);
  printRelicDetail(relic);

  const { confirm } = await inquirer.prompt([{
    type: 'confirm', name: 'confirm',
    message: chalk.yellow('确认分解？此操作不可撤销'),
    default: false,
  }]);
  if (!confirm) return saveData;

  const result = decomposeRelic(relicId, saveData.inventory, saveData.player.resources, saveData.pets);
  if (!result.success) { console.log(chalk.red(result.message)); return saveData; }

  console.log(chalk.green(result.message));
  return {
    ...saveData,
    player: { ...saveData.player, resources: result.newResources },
    inventory: { ...saveData.inventory, relics: result.newRelics },
  };
}

export async function handleRecommendEquip(saveData, pet) {
  const { recommendations, role } = recommendEquipment(pet, saveData.inventory);
  const roleLabel = { atk: '攻击型', tank: '坦克型', spd: '速度型', support: '辅助型' }[role] || '通用';
  const otherPetsEquipped = new Set(
    saveData.pets
      .filter(p => p.id !== pet.id)
      .flatMap(p => Object.values(p.equippedRelics || {}).filter(Boolean))
  );

  console.log(chalk.bold.cyan(`\n── 推荐穿戴  ${chalk.gray(`宠物定位：${roleLabel}`)} ──`));
  if (!recommendations.length) { console.log(chalk.gray('背包中没有遗器可推荐')); return saveData; }

  const upgrades = recommendations.filter(r => r.isUpgrade);
  if (upgrades.length > 0) {
    console.log(chalk.green(`\n可提升 ${upgrades.length} 个部位：`));
    for (const rec of upgrades) {
      const curId = pet.equippedRelics?.[rec.slot];
      const curRelic = curId ? saveData.inventory.relics.find(r => r.id === curId) : null;
      let note = '';
      if (curRelic?.locked) note = chalk.red(' [当前装备已锁定，跳过]');
      else if (rec.isLocked) note = chalk.red(' [候选遗器已锁定，跳过]');
      else if (otherPetsEquipped.has(rec.relic.id)) note = chalk.yellow(' [已被其他宠物穿戴，跳过]');
      console.log(`  ${chalk.cyan(SLOT_NAMES[rec.slot])}  ${fmtRelic(rec.relic)}${note}`);
      console.log(chalk.gray(`    ${rec.reason}`));
    }
  } else {
    console.log(chalk.gray('\n当前装备已是背包中最优配置'));
    return saveData;
  }

  const applyable = upgrades.filter(rec => {
    const curId = pet.equippedRelics?.[rec.slot];
    const curRelic = curId ? saveData.inventory.relics.find(r => r.id === curId) : null;
    if (curRelic?.locked) return false;
    if (rec.isLocked) return false;
    if (otherPetsEquipped.has(rec.relic.id)) return false;
    return true;
  });

  if (!applyable.length) {
    console.log(chalk.gray('所有推荐部位均被跳过（当前装备已锁定 / 候选遗器已锁定 / 已被其他宠物穿戴）'));
    return saveData;
  }

  const { confirm } = await inquirer.prompt([{
    type: 'confirm', name: 'confirm',
    message: `一键应用推荐穿戴（${applyable.length} 个部位）？`,
    default: true,
  }]);
  if (!confirm) return saveData;

  let updatedPet = pet;
  for (const rec of applyable) {
    const result = equipRelic(updatedPet, rec.relic.id, saveData.inventory);
    if (result.success) updatedPet = result.updatedPet;
  }

  console.log(chalk.green('推荐穿戴已应用！'));
  return { ...saveData, pets: saveData.pets.map(p => p.id === pet.id ? updatedPet : p) };
}
