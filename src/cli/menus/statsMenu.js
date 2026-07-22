/**
 * 数据统计面板菜单
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import boxen from 'boxen';
import { StatsService } from '../../services/StatsService.js';
import { calcPlayerLevelFromTotalExp, getPlayerLevelCurvePoints } from '../../core/playerExperience.js';
import { printDivider } from '../display.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, promptActionMenu, withPromptSaveContext } from '../menuUtils.js';
import { t } from '../../i18n/index.js';

async function pressEnter() {
  await inquirer.prompt([{ type: 'input', name: '_', message: chalk.gray(t('common.pressEnter')) }]);
}

function showAccountOverview(saveData) {
  const s = StatsService.getAccountStats(saveData);
  const pt = saveData.player.playerTotalExp || 0;
  const pv = calcPlayerLevelFromTotalExp(pt);
  const curve = getPlayerLevelCurvePoints(pv.level, 2);
  const curveLines = curve.map(row =>
    `    Lv.${row.level}  ${t('stats.totalExp')} ${row.totalExpAtLevel}  ${t('stats.expToNext')} ${row.expToNext}`,
  );
  const lines = [
    `${t('stats.trailblazer')}${chalk.bold(s.name)}`,
    `${t('stats.trailLevel')}${chalk.yellow(`Lv.${pv.level}`)}  ${t('stats.totalExp')} ${pt}  ${t('stats.expToNext')} ${pv.neededExp || '—'}`,
    `${t('stats.accountDays')}${chalk.yellow(s.accountAgeDays)} ${t('common.day')}`,
    `${t('stats.totalLogin')}${chalk.cyan(s.totalLoginDays)} ${t('common.day')}  ${t('stats.consecutiveLogin')}${chalk.green(s.consecutiveLoginDays)} ${t('common.day')}`,
    ``,
    chalk.gray(t('stats.growthCurve')),
    ...curveLines.map(l => chalk.gray(l)),
    ``,
    `${t('stats.petCount')}${chalk.cyan(s.totalPets)} ${t('common.count')}`,
    `${t('stats.totalBattles')}${chalk.red(s.totalBattles)} ${t('stats.timesUnit')}  ${t('stats.totalTraining')}${chalk.blue(s.totalTraining)} ${t('stats.timesUnit')}  ${t('stats.totalChats')}${chalk.green(s.totalChats)} ${t('stats.timesUnit')}`,
  ];
  console.log(boxen(lines.join('\n'), { title: t('stats.accountOverviewTitle'), titleAlignment: 'center', padding: 1, borderColor: 'cyan', borderStyle: 'round' }));
}

function showPetGrowth(saveData) {
  const pet = saveData.pets.find(p => p.id === saveData.activePetId);
  if (!pet) { console.log(chalk.gray(t('stats.noActivePet'))); return; }
  const s = StatsService.getPetStats(pet);
  const lines = [
    `${chalk.bold(s.name)}  Lv.${chalk.yellow(s.level)}  ${s.rarity}  ${s.element}`,
    `${t('stats.specialization')}${s.specialization}  ${t('stats.breakthrough')}${s.breakthroughStage}`,
    ``,
    `${t('stats.intimacy')}${chalk.magenta(s.intimacy)}  ${t('stats.companionDays')}${chalk.cyan(s.companionDays)} ${t('common.day')}`,
    `${t('stats.battles')}${chalk.red(s.battleCount)} ${t('stats.timesUnit')}  ${t('stats.training')}${chalk.blue(s.trainingCount)} ${t('stats.timesUnit')}  ${t('stats.chat')}${chalk.green(s.chatCount)} ${t('stats.timesUnit')}`,
    `${t('stats.chainWins')}${chalk.yellow(s.chainWins)}  ${t('stats.levelBossWins')}${chalk.red(s.levelBossWins)}`,
  ];
  console.log(boxen(lines.join('\n'), { title: t('stats.petGrowthTitle'), titleAlignment: 'center', padding: 1, borderColor: 'magenta', borderStyle: 'round' }));
}
function showChallengeRecords(saveData) {
  const s = StatsService.getChallengeStats(saveData);
  const tiers = s.dungeonBestTiers;
  const tierLines = Object.entries(tiers)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => `  ${k}: T${v}`);
  const lines = [
    `${t('stats.towerHighest')}${chalk.yellow(s.towerHighestFloor || t('stats.notChallenged'))}`,
    `${t('stats.towerTotalClears')}${chalk.cyan(s.allTimeTowerClears)} ${t('stats.timesUnit')}`,
    `${t('stats.dungeonTotalRuns')}${chalk.blue(s.allTimeDungeonRuns)} ${t('stats.timesUnit')}`,
    `${t('stats.eventTotalClears')}${chalk.green(s.allTimeEventClears)} ${t('stats.timesUnit')}`,
    `${t('stats.levelBossClears')}${chalk.red(s.levelBossClears)}`,
  ];
  if (tierLines.length > 0) {
    lines.push('', chalk.gray(t('stats.bestDungeonTiers')), ...tierLines);
  }
  console.log(boxen(lines.join('\n'), { title: t('stats.challengeRecordTitle'), titleAlignment: 'center', padding: 1, borderColor: 'yellow', borderStyle: 'round' }));
}

function showResourceSummary(saveData) {
  const r = StatsService.getResourceSnapshot(saveData);
  const lines = [
    `💰 ${t('res.gold')} ${chalk.yellow(r.gold)}    🍖 ${t('res.food')} ${chalk.green(r.food)}    📋 ${t('res.trainingTickets')} ${chalk.cyan(r.trainingTickets)}`,
    `⚡ ${t('res.stamina')} ${chalk.blue(r.stamina)}    💎 ${t('res.crystals')} ${chalk.magenta(r.crystals)}    🧪 ${t('res.potions')} ${chalk.green(r.potions)}`,
    `📖 ${t('res.skillBooks')} ${chalk.cyan(r.skillBooks)}    📘 ${t('stats.travelerGuide')} ${chalk.cyan(r.travelerGuides)}    🧪 ${t('stats.condensedAether')} ${chalk.cyan(r.characterMaterials)}`,
    `🔮 ${t('res.evolutionStones')} ${chalk.magenta(r.evolutionStones)}    🏅 ${t('res.bossTokens')} ${chalk.yellow(r.bossTokens)}`,
    `🔷 ${t('res.lightConeCores')} ${chalk.blue(r.lightConeCores)}    ✨ ${t('res.relicDust')} ${chalk.gray(r.relicDust)}`,
    ``,
    `${t('stats.relicInventory')}${chalk.cyan(r.relicCount)} ${t('common.piece')}    ${t('stats.lightConeInventory')}${chalk.cyan(r.lightConeCount)} ${t('stats.lightConeUnit')}`,
  ];
  console.log(boxen(lines.join('\n'), { title: t('stats.resourceSummaryTitle'), titleAlignment: 'center', padding: 1, borderColor: 'green', borderStyle: 'round' }));
}

export async function showStatsMenu(saveData) {
  return withPromptSaveContext(() => saveData, async () => {
    const action = await promptActionMenu(chalk.bold(t('stats.menuPrompt')), [
      { name: `  📊  ${t('stats.menu.account')}`, value: 'account' },
      { name: `  🐾  ${t('stats.menu.pet')}`, value: 'pet' },
      { name: `  🏆  ${t('stats.menu.challenge')}`, value: 'challenge' },
      { name: `  💰  ${t('stats.menu.resource')}`, value: 'resource' },
    ]);

    if (isMainMenuSignal(action)) return MAIN_MENU_SIGNAL;
    if (action === 'back') return saveData;

    const renderers = {
      account: showAccountOverview,
      pet: showPetGrowth,
      challenge: showChallengeRecords,
      resource: showResourceSummary,
    };

    if (renderers[action]) {
      console.log();
      renderers[action](saveData);
      await pressEnter();
    }

    return showStatsMenu(saveData);
  });
}
