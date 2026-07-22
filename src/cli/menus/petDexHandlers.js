/**
 * 收藏图鉴功能处理器：宠物图鉴 / 怪物图鉴 / 奖励 / 成就 / 神兽契约
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { printSuccess, printError } from '../display.js';
import { t } from '../../i18n/index.js';
import { getAllPetTemplates } from '../../config/pets.config.js';
import {
  buildCollectionDashboard, claimAchievementReward, claimCollectionReward,
  COLLECTION_REWARDS, getAchievementStatus, getCollectionSeriesName, getRewardCurrentCount,
} from '../../services/CollectionService.js';
import { getDivineContractStatus, recruitDivinePet } from '../../services/DivinePetService.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, mainMenuChoice } from '../menuUtils.js';
import {
  formatRewards, formatRewardGains, updateCollectionViewState, pause,
  printPetDexList, printMonsterDexList, tierLabel,
} from './petDexUtils.js';

const ALL_TEMPLATES = getAllPetTemplates();

export async function handlePetDex(saveData) {
  const ownedSpeciesIds = new Set(saveData.pets.map(p => p.speciesId));
  const currentSeries = saveData.collectionViewState?.petSeries || 'all';

  const { series } = await inquirer.prompt([{
    type: 'list', name: 'series', message: t('dex.chooseSeries'),
    default: currentSeries,
    choices: [
      { name: t('dex.seriesAll'), value: 'all' }, { name: t('dex.seriesWarpLane'), value: 'warp_lane' },
      { name: t('dex.seriesZodiac'), value: 'zodiac' },
      { name: t('dex.seriesCute'), value: 'cute' }, { name: t('dex.seriesDivine'), value: 'divine' },
      { name: t('dex.back'), value: 'back' }, mainMenuChoice(),
    ],
  }]);

  if (isMainMenuSignal(series)) return MAIN_MENU_SIGNAL;
  if (series === 'back') return saveData;

  saveData = updateCollectionViewState(saveData, { petSeries: series });
  const templates = series === 'all' ? ALL_TEMPLATES : ALL_TEMPLATES.filter(t => t.series === series);

  console.log(chalk.bold.cyan(`\n── 宠物图鉴 · ${series === 'all' ? '全部系列' : getCollectionSeriesName(series)} ──`));
  printPetDexList(templates, ownedSpeciesIds, saveData.pets);
  await pause();
  return saveData;
}

export async function handleMonsterDex(saveData) {
  const currentTier = saveData.collectionViewState?.monsterTier || 'all';

  const { tier } = await inquirer.prompt([{
    type: 'list', name: 'tier', message: t('dex.chooseTier'),
    default: currentTier,
    choices: [
      { name: t('dex.tierAll'), value: 'all' }, { name: t('dex.tierNormal'), value: 'normal' },
      { name: t('dex.tierElite'), value: 'elite' }, { name: 'Boss', value: 'boss' },
      { name: t('dex.back'), value: 'back' }, mainMenuChoice(),
    ],
  }]);

  if (isMainMenuSignal(tier)) return MAIN_MENU_SIGNAL;
  if (tier === 'back') return saveData;

  saveData = updateCollectionViewState(saveData, { monsterTier: tier });
  const entries = buildCollectionDashboard(saveData).monsterDexEntries
    .filter(entry => tier === 'all' || entry.tier === tier)
    .sort((a, b) => {
      if (a.seen !== b.seen) return Number(b.seen) - Number(a.seen);
      if (a.recommendedLevel !== b.recommendedLevel) return a.recommendedLevel - b.recommendedLevel;
      return a.name.localeCompare(b.name, 'zh-Hans-CN');
    });

  console.log(chalk.bold.cyan(`\n── 怪物图鉴 · ${tierLabel(tier)} ──`));
  printMonsterDexList(entries);
  await pause();
  return saveData;
}

export async function handleCollectionRewards(saveData) {
  const dashboard = buildCollectionDashboard(saveData);
  const rows = COLLECTION_REWARDS.map(reward => {
    const current = getRewardCurrentCount(reward, dashboard.progress);
    const reached = current >= reward.threshold;
    const claimed = Boolean(saveData.collectionRewards?.[reward.id]);
    return { reward, current, reached, claimed, rewardStr: formatRewards(reward.rewards) };
  });

  console.log(chalk.bold.cyan('\n── 收藏奖励 ──'));
  for (const row of rows) {
    const status = row.claimed ? chalk.gray('[已领取]') : row.reached ? chalk.green('[可领取]') : chalk.gray(`[${row.current}/${row.reward.threshold}]`);
    console.log(`  ${status} ${chalk.cyan(row.reward.desc)}  ${chalk.gray(row.rewardStr)}`);
  }

  const claimable = rows.filter(row => row.reached && !row.claimed);
  if (claimable.length === 0) { console.log(chalk.gray(`\n${t('dex.noRewards')}`)); await pause(); return saveData; }

  const { rewardId } = await inquirer.prompt([{
    type: 'list', name: 'rewardId', message: t('dex.chooseReward'),
    choices: [
      ...claimable.map(row => ({ name: `${row.reward.desc}  ${chalk.green(row.rewardStr)}`, value: row.reward.id })),
      { name: t('dex.claimAll'), value: 'all' }, { name: t('dex.cancelBtn'), value: 'cancel' }, mainMenuChoice(),
    ],
  }]);
  if (isMainMenuSignal(rewardId)) return MAIN_MENU_SIGNAL;
  if (rewardId === 'cancel') return saveData;

  if (rewardId === 'all') {
    let nextSaveData = saveData;
    for (const row of claimable) {
      const result = claimCollectionReward(row.reward.id, nextSaveData.pets, nextSaveData.collectionRewards || {}, nextSaveData.player.resources, nextSaveData.monsterDex || {});
      if (result.success) {
        nextSaveData = { ...nextSaveData, player: { ...nextSaveData.player, resources: result.newResources }, collectionRewards: result.newCollectionRewards };
        printSuccess(result.message);
      }
    }
    return nextSaveData;
  }

  const result = claimCollectionReward(rewardId, saveData.pets, saveData.collectionRewards || {}, saveData.player.resources, saveData.monsterDex || {});
  if (!result.success) { printError(result.message); return saveData; }

  printSuccess(result.message);
  console.log(chalk.gray(`  ${formatRewardGains(result.rewards)}`));
  return { ...saveData, player: { ...saveData.player, resources: result.newResources }, collectionRewards: result.newCollectionRewards };
}

export async function handleAchievements(saveData) {
  const achievements = getAchievementStatus(saveData.pets, saveData.achievements || {});
  console.log(chalk.bold.cyan('\n── 系列成就 ──'));
  for (const achievement of achievements) {
    const status = achievement.claimed ? chalk.gray('✓ 已领取') : achievement.unlocked ? chalk.green('✦ 可领取') : chalk.gray(`○ ${achievement.current}/${achievement.condition}`);
    console.log(`  ${status} ${chalk.cyan(achievement.name)}  ${chalk.gray(achievement.desc)}  ${chalk.yellow(formatRewards(achievement.reward))}`);
  }

  const claimable = achievements.filter(item => item.unlocked && !item.claimed);
  if (claimable.length === 0) { console.log(chalk.gray(`\n${t('dex.noAch')}`)); await pause(); return saveData; }

  const { achId } = await inquirer.prompt([{
    type: 'list', name: 'achId', message: t('dex.chooseAch'),
    choices: [
      ...claimable.map(item => ({ name: `${item.name}  ${chalk.green(formatRewards(item.reward))}`, value: item.id })),
      { name: t('dex.claimAll'), value: 'all' }, { name: t('dex.cancelBtn'), value: 'cancel' }, mainMenuChoice(),
    ],
  }]);
  if (isMainMenuSignal(achId)) return MAIN_MENU_SIGNAL;
  if (achId === 'cancel') return saveData;

  if (achId === 'all') {
    let nextSaveData = saveData;
    for (const item of claimable) {
      const result = claimAchievementReward(item.id, nextSaveData.achievements || {}, nextSaveData.player.resources);
      if (result.success) {
        nextSaveData = { ...nextSaveData, player: { ...nextSaveData.player, resources: result.newResources }, achievements: result.newAchievements };
        printSuccess(result.message);
      }
    }
    return nextSaveData;
  }

  const result = claimAchievementReward(achId, saveData.achievements || {}, saveData.player.resources);
  if (!result.success) { printError(result.message); return saveData; }
  printSuccess(result.message);
  return { ...saveData, player: { ...saveData.player, resources: result.newResources }, achievements: result.newAchievements };
}

export async function handleDivineContracts(saveData) {
  const contracts = getDivineContractStatus(saveData);
  console.log(chalk.bold.cyan('\n── 神兽契约 ──'));
  console.log(chalk.gray(t('dex.divineSigils', { n: saveData.player.resources.divineSigils || 0 })));

  for (const contract of contracts) {
    const status = contract.owned ? chalk.gray('✓ 已拥有')
      : contract.canRecruit ? chalk.magenta(`✦ ${t('dex.contractCanRecruit')}`)
      : contract.unlocked ? chalk.yellow('○ 条件达成，资源不足')
      : chalk.gray(`○ 击败 ${contract.currentKills}/${contract.requiredKills}`);
    console.log(`  ${status} ${chalk.cyan(contract.template.name)}  ${chalk.gray(contract.sourceHint)}  ${chalk.yellow(formatRewards(contract.cost))}`);
  }

  const available = contracts.filter(item => !item.owned);
  if (available.length === 0) { console.log(chalk.gray(`\n${t('dex.allOwned')}`)); await pause(); return saveData; }

  const { speciesId } = await inquirer.prompt([{
    type: 'list', name: 'speciesId', message: t('dex.chooseContract'),
    choices: [
      ...available.map(item => ({
        name: `${item.template.name}  ${item.canRecruit ? chalk.magenta(t('dex.contractCanRecruit')) : chalk.gray(t('dex.contractProgress', { cur: item.currentKills, req: item.requiredKills }))}  ${chalk.gray(formatRewards(item.cost))}`,
        value: item.speciesId, disabled: !item.canRecruit,
      })),
      { name: t('dex.back'), value: 'cancel' }, mainMenuChoice(),
    ],
  }]);
  if (isMainMenuSignal(speciesId)) return MAIN_MENU_SIGNAL;
  if (speciesId === 'cancel') return saveData;

  const contract = contracts.find(item => item.speciesId === speciesId);
  const petName = contract.template.name;

  const result = recruitDivinePet(saveData, speciesId, petName);
  if (!result.success) { printError(result.message); return saveData; }
  printSuccess(result.message);
  return result.updatedSaveData;
}
