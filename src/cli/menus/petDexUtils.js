/**
 * 收藏图鉴 UI 工具函数
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { colorElement } from '../display.js';
import { t } from '../../i18n/index.js';
import { inferEnemyPath, getPathLabel, getPathForSpecies } from '../../config/paths.config.js';
import { formatMonsterToughnessPreview } from '../../core/battleToughness.js';
import { getPetTitles, RESOURCE_LABELS } from '../../services/CollectionService.js';

export function progressBar(current, total, width) {
  if (!total) return chalk.gray('░'.repeat(width));
  const filled = Math.min(width, Math.round((current / total) * width));
  return `${chalk.green('█'.repeat(filled))}${chalk.gray('░'.repeat(width - filled))} ${Math.round((current / total) * 100)}%`;
}

export function tierLabel(tier) {
  return { all: '全部', normal: '普通怪', elite: '精英怪', boss: 'Boss' }[tier] || tier;
}

export function formatRewards(rewards = {}) {
  return Object.entries(rewards).map(([key, value]) => `${RESOURCE_LABELS[key] || key}×${value}`).join(' ');
}

export function formatRewardGains(rewards = {}) {
  return Object.entries(rewards).map(([key, value]) => `${RESOURCE_LABELS[key] || key} +${value}`).join('  ');
}

export function updateCollectionViewState(saveData, patch) {
  return {
    ...saveData,
    collectionViewState: {
      lastSection: 'overview', petSeries: 'all', monsterTier: 'all',
      ...(saveData.collectionViewState || {}), ...patch,
    },
  };
}

export async function pause() {
  await inquirer.prompt([{ type: 'input', name: '_', message: chalk.gray(t('dex.pressEnter')) }]);
}

export function renderCollectionOverview(dashboard) {
  console.log(chalk.bold.cyan(`\n${t('dex.overview.title')}`));
  console.log(chalk.bold(t('dex.overview.nextRewards')));
  if (dashboard.nextRewards.length === 0) {
    console.log(chalk.gray(t('dex.overview.allClaimed')));
  } else {
    for (const reward of dashboard.nextRewards) {
      console.log(`  · ${chalk.cyan(reward.desc)}  ${chalk.gray(`${reward.current}/${reward.threshold}`)}  ${chalk.yellow(formatRewards(reward.rewards))}`);
    }
  }

  console.log(chalk.bold(`\n${t('dex.overview.missing')}`));
  for (const pet of dashboard.missingPets.slice(0, 4)) {
    console.log(t('dex.overview.missingPet', { label: chalk.cyan(pet.label), hint: chalk.gray(pet.hint) }));
  }
  for (const monster of dashboard.missingMonsters.slice(0, 4)) {
    console.log(t('dex.overview.missingMonster', { label: chalk.cyan(monster.label), hint: chalk.gray(monster.hint) }));
  }

  console.log(chalk.bold(`\n${t('dex.overview.nextStep')}`));
  console.log(chalk.gray(t('dex.overview.tip1')));
  console.log(chalk.gray(t('dex.overview.tip2')));
  console.log(chalk.gray(t('dex.overview.tip3')));
}

export function printPetDexList(templates, ownedIds, ownedPets) {
  const ownedCount = templates.filter(template => ownedIds.has(template.id)).length;
  console.log(chalk.gray(t('dex.petOwned', { count: ownedCount, total: templates.length })));
  console.log();
  for (const template of templates) {
    const owned = ownedIds.has(template.id);
    const pets = ownedPets.filter(pet => pet.speciesId === template.id);
    const titles = pets.map(pet => {
      const petTitles = getPetTitles(pet);
      return petTitles.length > 0 ? `${pet.name}[${petTitles[0]}]` : pet.name;
    });
    const pathLabel = getPathLabel(getPathForSpecies(template.id));
    console.log(`  ${owned ? chalk.green('✓') : chalk.gray('○')} ${owned ? chalk.cyan(template.name) : chalk.gray(template.name)}  ${colorElement(template.element)}  ${chalk.magenta(`命途 ${pathLabel}`)}  ${chalk.gray(template.description)}`);
    if (owned && titles.length > 0) {
      console.log(chalk.gray(t('dex.petOwnedList', { names: titles.join('、') })));
    } else if (!owned && template.series === 'divine') {
      console.log(chalk.gray(t('dex.petDivineHint')));
    }
  }
}

export function printMonsterDexList(entries) {
  for (const entry of entries) {
    const stateMark = entry.seen ? chalk.green('✓') : chalk.gray('○');
    const pathLabel = getPathLabel(inferEnemyPath(entry));
    const status = entry.seen
      ? chalk.gray(`已发现  击败 ${entry.defeatedCount} 次${entry.bestLevel ? `  最高 Lv.${entry.bestLevel}` : ''}`)
      : chalk.gray(`未发现  建议：${entry.sourceHint}`);
    console.log(`  ${stateMark} ${entry.seen ? chalk.cyan(entry.name) : chalk.gray(entry.name)}  ${colorElement(entry.element)}  ${chalk.magenta(`命途 ${pathLabel}`)}  ${chalk.gray(`[${tierLabel(entry.tier)} / ${entry.source}]`)}`);
    console.log(chalk.gray(`    ${formatMonsterToughnessPreview(entry)}`));
    console.log(`    ${status}`);
  }
}
