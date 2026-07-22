/**
 * 副本菜单工具：结算展示 / 存档合并 / 输入工具 / 推荐路径
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { printLevelUp } from '../display.js';
import { recordMonsterEncounter } from '../../services/CollectionService.js';
import { RELIC_SETS, SLOT_NAMES, STAT_NAMES, getLCPassiveDesc } from '../../logic/Equipment.js';
import { colorStars } from '../../ui/EquipmentMenu.js';
import { t } from '../../i18n/index.js';

export async function pressEnterToContinue() {
  await inquirer.prompt([{ type: 'input', name: '_', message: chalk.gray(t('common.pressEnter')) }]);
}

export async function promptFloorNumber(message, min, max, initial) {
  const { value } = await inquirer.prompt([{
    type: 'input', name: 'value', message,
    default: String(initial),
    validate(input) {
      const num = Number(input);
      if (!Number.isInteger(num)) return t('dungeon.errInt');
      if (num < min || num > max) return t('dungeon.errFloor', { min, max });
      return true;
    },
  }]);
  const num = Number(value);
  return Number.isInteger(num) ? num : null;
}

export function mergeResourceDrops(resources) {
  return Object.fromEntries(
    Object.entries(resources || {}).filter(([, amount]) => typeof amount === 'number' && amount > 0)
  );
}

export function mergeInventoryWithRewards(inventory, rewards = {}, resultInventory = null) {
  const baseInventory = resultInventory || inventory || { relics: [], lightCones: [] };
  const relicMap = new Map((baseInventory.relics || []).map(item => [item.id, item]));
  const lightConeMap = new Map((baseInventory.lightCones || []).map(item => [item.id, item]));
  for (const relic of rewards.relics || []) { if (relic?.id) relicMap.set(relic.id, relic); }
  for (const lc of rewards.lightCones || []) { if (lc?.id) lightConeMap.set(lc.id, lc); }
  return { relics: [...relicMap.values()], lightCones: [...lightConeMap.values()] };
}

export function applyChallengeResult(saveData, pet, result) {
  const petMap = result.settlement.updatedPets?.length
    ? new Map(result.settlement.updatedPets.map(p => [p.id, p]))
    : null;
  return {
    ...saveData,
    pets: petMap
      ? saveData.pets.map(item => petMap.get(item.id) || item)
      : saveData.pets.map(item => item.id === pet.id ? result.settlement.updatedPet : item),
    player: { ...saveData.player, resources: result.settlement.newResources },
    inventory: mergeInventoryWithRewards(saveData.inventory, result.settlement?.extraRewards, result.newInventory),
    challengeRecords: result.updatedChallengeRecords,
    monsterDex: recordMonsterEncounter(saveData.monsterDex || {}, result.enemy, result.battleResult.winner === 'player'),
  };
}

export function printExtraInventoryPreview(rewards) {
  const relics = rewards?.relics || [];
  const lightCones = rewards?.lightCones || [];
  if (relics.length > 0) {
    console.log(chalk.bold(`\n${t('dungeon.extraRelics')}`));
    for (const relic of relics) {
      console.log(`  · ${colorStars(relic.stars)} ${RELIC_SETS[relic.setId]?.name || relic.setId} · ${SLOT_NAMES[relic.slot]} · ${STAT_NAMES[relic.mainStat.key] || relic.mainStat.key}`);
    }
  }
  if (lightCones.length > 0) {
    console.log(chalk.bold(`\n${t('dungeon.extraLC')}`));
    for (const lc of lightCones) {
      console.log(`  · ${colorStars(lc.stars)} ${lc.name}  ${chalk.gray(getLCPassiveDesc(lc))}`);
    }
  }
}

export function printDungeonSettlement(dungeon, tier, settlement, printDropsSummary) {
  console.log(chalk.bold(`\n${t('dungeon.settle', { dname: dungeon.name, tier })}`));
  if (
    settlement.expGained <= 0 &&
    Object.keys(settlement.drops || {}).length === 0 &&
    Object.keys(settlement.extraRewards.resources || {}).length === 0 &&
    (settlement.extraRewards.relics || []).length === 0 &&
    (settlement.extraRewards.lightCones || []).length === 0
  ) { console.log(chalk.gray(t('bossUi.noLoot'))); return; }

  if (settlement.petResults?.length) {
    console.log(t('bossUi.squadExpPre') + chalk.yellow('+' + settlement.expGained));
    for (const pr of settlement.petResults) {
      console.log(t('bossUi.petExpPre', { name: pr.updatedPet.name }) + chalk.yellow('+' + pr.expGained));
    }
  } else {
    console.log(t('bossUi.expSoloPre') + chalk.yellow('+' + settlement.expGained));
  }
  if ((settlement.extraRewards.expMultiplier || 1) > 1) {
    console.log(`  ${chalk.cyan(t('dungeon.expMult'))} ×${chalk.cyan(settlement.extraRewards.expMultiplier.toFixed(2))}`);
  }
  printDropsSummary({ ...settlement.drops, ...mergeResourceDrops(settlement.extraRewards.resources) });

  if ((settlement.extraRewards.relics || []).length > 0) {
    console.log(chalk.bold(`\n${t('dungeon.newRelicDrops')}`));
    for (const relic of settlement.extraRewards.relics) {
      console.log(`  · ${colorStars(relic.stars)} ${RELIC_SETS[relic.setId]?.name || relic.setId} · ${SLOT_NAMES[relic.slot]} · ${STAT_NAMES[relic.mainStat.key] || relic.mainStat.key}`);
    }
  }
  if ((settlement.extraRewards.lightCones || []).length > 0) {
    console.log(chalk.bold(`\n${t('dungeon.newLCDrops')}`));
    for (const lc of settlement.extraRewards.lightCones) {
      console.log(`  · ${colorStars(lc.stars)} ${lc.name}  ${chalk.gray(getLCPassiveDesc(lc))}`);
    }
  }
}

export function printChallengeSettlement({ title, settlement, extraResources = {}, extraNote = '' }, printDropsSummary) {
  console.log(chalk.bold(`\n${t('dungeon.challengeSettle', { title })}`));
  if (
    settlement.expGained <= 0 &&
    Object.keys(settlement.drops || {}).length === 0 &&
    Object.keys(extraResources?.resources || extraResources || {}).length === 0 &&
    (extraResources?.relics || []).length === 0 &&
    (extraResources?.lightCones || []).length === 0
  ) { console.log(chalk.gray(t('bossUi.noLoot'))); return; }

  if (settlement.petResults?.length) {
    console.log(t('bossUi.squadExpPre') + chalk.yellow('+' + settlement.expGained));
    for (const pr of settlement.petResults) {
      console.log(t('bossUi.petExpPre', { name: pr.updatedPet.name }) + chalk.yellow('+' + pr.expGained));
    }
  } else {
    console.log(t('bossUi.expSoloPre') + chalk.yellow('+' + settlement.expGained));
  }
  printDropsSummary({ ...settlement.drops, ...mergeResourceDrops(extraResources?.resources || extraResources) });
  printExtraInventoryPreview(extraResources);
  if (extraNote) console.log(`\n${extraNote}`);
}

const GUIDE_TIP_KEYS = {
  early: ['dungeon.tip.early.0', 'dungeon.tip.early.1', 'dungeon.tip.early.2', 'dungeon.tip.early.3'],
  mid: ['dungeon.tip.mid.0', 'dungeon.tip.mid.1', 'dungeon.tip.mid.2', 'dungeon.tip.mid.3'],
  late: ['dungeon.tip.late.0', 'dungeon.tip.late.1', 'dungeon.tip.late.2', 'dungeon.tip.late.3'],
  end: ['dungeon.tip.end.0', 'dungeon.tip.end.1', 'dungeon.tip.end.2', 'dungeon.tip.end.3', 'dungeon.tip.end.4'],
};

export function printProgressGuide(petLevel) {
  console.log(chalk.bold.cyan(`\n${t('dungeon.guideTitle')}`));
  let stageKey;
  let tipKeys;
  if (petLevel < 40) {
    stageKey = 'dungeon.stage.early';
    tipKeys = GUIDE_TIP_KEYS.early;
  } else if (petLevel < 80) {
    stageKey = 'dungeon.stage.mid';
    tipKeys = GUIDE_TIP_KEYS.mid;
  } else if (petLevel < 140) {
    stageKey = 'dungeon.stage.late';
    tipKeys = GUIDE_TIP_KEYS.late;
  } else {
    stageKey = 'dungeon.stage.end';
    tipKeys = GUIDE_TIP_KEYS.end;
  }
  console.log(chalk.yellow(t('dungeon.currentStage', { stage: t(stageKey) })));
  for (const k of tipKeys) console.log(chalk.gray(`  · ${t(k)}`));
  console.log();
}

export function handleSettlementLevelUp(pet, settlement, printLevelUpFn) {
  if (settlement.leveledUp) {
    printLevelUpFn(pet.name, settlement.newLevel - 1, settlement.newLevel);
  }
}
