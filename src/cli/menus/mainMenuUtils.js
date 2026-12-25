/**
 * 主菜单工具：状态面板 / 挂机结算 / 存档 / 退出
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import boxen from 'boxen';
import { printBanner, colorPetRarity, colorMood, makeProgressBar, printInfo, printLevelUp } from '../display.js';
import { OfflineRewardService } from '../../services/OfflineRewardService.js';
import { ResourceService } from '../../services/ResourceService.js';
import { normalizeSaveData, SAVE_VERSION } from '../../models/SaveData.js';
import {
  addPlayerExp,
  calcPlayerLevel,
  formatAdventurerExpLine,
  formatAdventurerLevelUpLine,
  getPlayerDisplayName,
  mergePlayerProgressionSnapshots,
} from '../../services/PlayerProgressionService.js';
import { now } from '../../utils/time.js';
import { isMainMenuSignal, getMainMenuPayload, consumeLastPromptSavedData } from '../menuUtils.js';
import { t } from '../../i18n/index.js';
import { getDisplayUnitName } from '../../i18n/displayUnits.js';

export function printStatusPanel(saveData, pet, level, currentExp, neededExp, progress, summary) {
  const r = saveData.player.resources;
  const expBar = makeProgressBar(progress, 18);
  const staminaPct = Math.min(1, (r.stamina || 0) / 240);
  const staminaBar = makeProgressBar(staminaPct, 10);
  const staminaNum = r.stamina || 0;
  const staminaStr = staminaNum > 240
    ? chalk.yellow(`${staminaNum}`) + chalk.gray('/240 ↑')
    : chalk.blue(`${staminaNum}`) + chalk.gray('/240');

  const pl = calcPlayerLevel(saveData.player.playerTotalExp || 0);
  const plBar = makeProgressBar(pl.progress, 10);

  const left = [
    `${chalk.bold.white(getPlayerDisplayName(saveData.player, saveData.pets))}  Lv.${chalk.yellow(pl.level)}  ${plBar}  ${chalk.gray(t('status.consecutiveLogin', { days: summary.consecutiveDays }))}`,
    ``,
    `${chalk.cyan.bold(getDisplayUnitName(pet))}  Lv.${chalk.yellow(level)}  ${colorPetRarity(pet)}`,
    `EXP  ${expBar}  ${neededExp === Infinity ? chalk.gray('MAX') : chalk.gray(`${currentExp}/${neededExp}`)}`,
    `${t('status.moodLabel')} ${colorMood(pet.mood)}`,
    ``,
    `💰 ${chalk.yellow(r.gold || 0)}  🍖 ${chalk.green(r.food || 0)}  📋 ${chalk.cyan(r.trainingTickets || 0)}  💎 ${chalk.magenta(r.crystals || 0)}  🎫 ${chalk.cyan(r.starRailPass || 0)}/${chalk.yellow(r.starRailSpecialPass || 0)}`,
    `⚡ ${t('status.stamina')} ${staminaBar} ${staminaStr}`,
  ].join('\n');

  const borderColor = pet.rarity === 'mythic' ? 'red' : pet.rarity === 'legendary' ? 'yellow' : pet.rarity === 'epic' ? 'magenta' : pet.rarity === 'sr' ? 'blue' : 'cyan';
  console.log(boxen(left, { title: t('status.title'), titleAlignment: 'center', padding: { top: 0, bottom: 0, left: 2, right: 2 }, borderColor, borderStyle: 'round' }));
}

export async function handleOfflineReward(saveData) {
  const pet = saveData.pets.find(p => p.id === saveData.activePetId);
  if (!pet) return saveData;

  if (!saveData.offlineRewardPending) {
    printInfo(t('common.noOffline'));
    await pressEnterToContinue();
    return saveData;
  }

  const currentTime = now();
  const { rewards, updatedPet, leveledUp, newLevel } = OfflineRewardService.calculate(
    pet, currentTime - (saveData.offlineRewardMillis || 0), currentTime,
  );
  if (!rewards) {
    printInfo(t('common.offlineShort'));
    await pressEnterToContinue();
    return { ...saveData, offlineRewardPending: false, offlineRewardMillis: 0 };
  }

  const playerExpResult = addPlayerExp(saveData.player.playerTotalExp || 0, rewards.playerExp || 0);

  console.log(chalk.bold.cyan(`\n${t('common.offlineTitle')}`));
  console.log(OfflineRewardService.formatRewards(rewards));
  if (leveledUp) console.log(chalk.yellow(`\n${t('common.offlinePetLevelUp', { name: getDisplayUnitName(pet), level: newLevel })}`));
  if (rewards.playerExp > 0) console.log(chalk.gray(formatAdventurerExpLine(rewards.playerExp)));
  if (playerExpResult.leveledUp) {
    console.log(chalk.yellow.bold(formatAdventurerLevelUpLine(
      saveData.player,
      saveData.pets,
      playerExpResult.oldLevel,
      playerExpResult.newLevel,
    )));
  }

  const newResources = ResourceService.add(saveData.player.resources, {
    gold: rewards.gold, food: rewards.food, crystals: rewards.crystals,
  });

  await pressEnterToContinue();
  return {
    ...saveData,
    pets: saveData.pets.map(p => p.id === pet.id ? updatedPet : p),
    player: {
      ...saveData.player,
      resources: newResources,
      playerTotalExp: playerExpResult.newTotalExp,
      playerLevel: playerExpResult.newLevel,
    },
    offlineRewardPending: false,
    offlineRewardMillis: 0,
  };
}

export async function handleExit(saveData, storage) {
  const exitTime = now();
  const finalData = { ...ResourceService.settleStaminaRegen(saveData, exitTime), lastExitTime: exitTime, offlineRewardPending: true };
  if (!await storage.save(finalData)) {
    console.error(chalk.red(t('common.exitSaveFailed')));
    return false;
  }
  console.log(chalk.cyan(`\n${t('common.goodbye')}\n`));
  return true;
}

export async function autoSave(saveData, storage) {
  const normalized = normalizeSaveData(saveData);
  if (!normalized) { console.error(t('common.autoSaveSkip')); return; }
  await storage.save({ ...normalized, lastExitTime: now() });
}

function tryMergePartialSave(currentSaveData, partial) {
  if (!partial || typeof partial !== 'object') return null;
  if (partial.saveVersion != null && partial.saveVersion !== SAVE_VERSION) return null;
  const merged = { ...currentSaveData, ...partial };
  merged.player = mergePlayerProgressionSnapshots(currentSaveData?.player, partial.player);
  if (!Array.isArray(merged.pets) || merged.pets.length === 0) {
    merged.pets = currentSaveData.pets;
  }
  if (!merged.activePetId && currentSaveData.activePetId) {
    merged.activePetId = currentSaveData.activePetId;
  }
  return merged;
}

export async function resolveNextSaveData(nextSaveData, currentSaveData, storage) {
  if (isMainMenuSignal(nextSaveData)) {
    const fromPrompt = consumeLastPromptSavedData();
    const payload = getMainMenuPayload(nextSaveData);
    let normalized = normalizeSaveData(fromPrompt) || normalizeSaveData(payload);
    if (!normalized) {
      const merged = tryMergePartialSave(currentSaveData, fromPrompt) || tryMergePartialSave(currentSaveData, payload);
      normalized = normalizeSaveData(merged) || merged;
    }
    if (!normalized) normalized = normalizeSaveData(currentSaveData) || currentSaveData;
    await autoSave(normalized, storage);
    return normalized;
  }
  const direct = normalizeSaveData(nextSaveData);
  if (direct) return direct;
  if (!nextSaveData || typeof nextSaveData !== 'object') {
    return normalizeSaveData(currentSaveData) || currentSaveData;
  }
  if (nextSaveData.saveVersion != null && nextSaveData.saveVersion !== SAVE_VERSION) {
    return normalizeSaveData(currentSaveData) || currentSaveData;
  }
  const merged = tryMergePartialSave(currentSaveData, nextSaveData);
  return normalizeSaveData(merged) || merged || normalizeSaveData(currentSaveData) || currentSaveData;
}

async function pressEnterToContinue() {
  await inquirer.prompt([{ type: 'input', name: '_', message: chalk.gray(t('common.pressEnter')) }]);
}
