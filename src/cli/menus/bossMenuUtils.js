/**
 * Boss 菜单工具：难度评估 + 战斗结果打印 + 通用辅助
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import boxen from 'boxen';
import { BossService } from '../../services/BossService.js';
import { t } from '../../i18n/index.js';
import { getDisplayUnitName } from '../../i18n/displayUnits.js';

function getBossDisplayName(boss) {
  const key = `boss.name.${boss.id}`;
  const translated = t(key);
  return translated === key ? (getDisplayUnitName(boss) || boss.name) : translated;
}

function dropLabel(k) {
  return t(`res.${k}`) || k;
}

export function getBossDifficulty(level, boss, type = 'daily') {
  const effectiveLevel = Math.floor(level * (boss.levelScale || 1.2));
  let score = type === 'weekly' ? 4 : 3;
  const gap = effectiveLevel - level;
  if (gap >= 15) score += 1;
  else if (gap >= 8) score += 0.5;
  if ((boss.baseStats?.hp || 0) >= 1200) score += 0.5;
  if ((boss.baseStats?.atk || 0) >= 350) score += 0.5;
  if ((boss.skills?.length || 0) >= 6) score += 0.5;
  if (type === 'level') {
    if ((boss.requiredLevel || 0) >= 150) score += 0.5;
    if ((boss.requiredLevel || 0) >= 200) score += 0.5;
  }
  const tier = Math.max(2, Math.min(5, Math.ceil(score)));
  const stars = t('bossUi.starN', { n: tier });
  return { tier, stars, label: t(`star.diff${tier}`), hint: t(`diff.hint${tier}`), effectiveLevel };
}

export function printBossDifficulty(level, boss, type) {
  const diff = getBossDifficulty(level, boss, type);
  console.log(chalk.gray(t('bossUtils.diffPre')) + chalk.red(diff.stars) + ' ' + chalk.white(diff.label) + chalk.gray(t('bossUtils.lvPart', { lv: diff.effectiveLevel })));
  console.log(chalk.gray(t('bossUtils.hint', { text: diff.hint })));
}

export async function showChallengeStatus(saveData, pet, level, bossRecord) {
  console.log(chalk.bold.cyan(t('bossUtils.statusTitle')));
  console.log(chalk.gray(t('bossUtils.dailyLine')));
  console.log(chalk.gray(t('bossUtils.weeklyLine')));

  const dailyBoss = BossService.getDailyBoss(bossRecord);
  const weeklyBoss = BossService.getWeeklyBoss(bossRecord);
  const dailyDiff = getBossDifficulty(level, dailyBoss, 'daily');
  const weeklyDiff = getBossDifficulty(level, weeklyBoss, 'weekly');

  const dailyReady = BossService.canChallengeDailyBoss(bossRecord);
  const weeklyReady = BossService.canChallengeWeeklyBoss(bossRecord);
  const dstatus = dailyReady ? chalk.green(t('boss.fmt.ready')) : chalk.gray(BossService.formatCooldown(BossService.dailyBossCooldownRemaining(bossRecord)));
  const wstatus = weeklyReady ? chalk.green(t('boss.fmt.ready')) : chalk.gray(BossService.formatCooldown(BossService.weeklyBossCooldownRemaining(bossRecord)));
  const ddiffg = `${dailyDiff.stars} ${dailyDiff.label}`;
  const wdiffg = `${weeklyDiff.stars} ${weeklyDiff.label}`;
  console.log(t('bossUtils.dailyStatus', { status: dstatus, diff: chalk.gray(ddiffg) }));
  console.log(t('bossUtils.weeklyStatus', { status: wstatus, diff: chalk.gray(wdiffg) }));

  console.log(chalk.bold(t('bossUtils.levelList')));
  const levelBossStatus = BossService.getLevelBossStatus(level, bossRecord);
  if (levelBossStatus.length === 0) {
    console.log(chalk.gray(t('bossUtils.level50')));
  } else {
    for (const b of levelBossStatus) {
      const icon = b.unlocked ? '🏆' : '🔒';
      const meta = chalk.gray(`Lv.${b.requiredLevel}  ${t('bossUtils.clearedN', { c: b.clearCount })}`);
      console.log(`  ${icon} ${chalk.white(getBossDisplayName(b))}  ${meta}`);
    }
    const locked = [50, 100, 150, 200].filter(lv => lv > level);
    for (const lv of locked) {
      console.log(chalk.gray(t('bossUtils.levelLockLine', { n: lv })));
    }
  }
  const tok = saveData.player.resources.bossTokens || 0;
  console.log(`  🎫 ${t('res.bossTokens')}${t('bossUtils.tokenDelim')}${chalk.yellow(String(tok))}${t('bossUtils.tokenTail')}`);
  await pressEnterToContinue();
  return saveData;
}

export function printBattleOutcome(winner) {
  const title = t('bossUi.outcomeTitle');
  if (winner === 'player') {
    console.log('\n' + boxen(chalk.bold.green(t('bossUi.outcomeWin')), { padding: 1, borderColor: 'green', borderStyle: 'round', title, titleAlignment: 'center' }));
  } else if (winner === 'enemy') {
    console.log('\n' + boxen(chalk.bold.red(t('bossUi.outcomeLose')), { padding: 1, borderColor: 'red', borderStyle: 'round', title, titleAlignment: 'center' }));
  } else {
    console.log('\n' + boxen(chalk.bold.yellow(t('bossUi.outcomeDraw')), { padding: 1, borderColor: 'yellow', borderStyle: 'round', title, titleAlignment: 'center' }));
  }
}

export function printBossSettlement(settlement, bossName) {
  console.log(chalk.bold(`\n${t('bossUi.settle', { name: bossName })}`));
  if (settlement.expGained <= 0 && Object.keys(settlement.drops || {}).length === 0) {
    console.log(chalk.gray(t('bossUi.noLoot')));
    return;
  }
  if (settlement.petResults?.length) {
    console.log(t('bossUi.squadExpPre') + chalk.yellow('+' + settlement.expGained));
    for (const pr of settlement.petResults) {
      console.log(t('bossUi.petExpPre', { name: getDisplayUnitName(pr.updatedPet) }) + chalk.yellow('+' + pr.expGained));
    }
  } else {
    console.log(t('bossUi.expSoloPre') + chalk.yellow('+' + settlement.expGained));
  }
  printDropsSummary(settlement.drops);
}

const DROP_LINE = {
  gold: { icon: '💰', color: 'yellow' },
  food: { icon: '🍖', color: 'green' },
  trainingTickets: { icon: '📋', color: 'cyan' },
  crystals: { icon: '💎', color: 'magenta' },
  evolutionStones: { icon: '🪨', color: 'blue' },
  breakthroughMats: { icon: '⚡', color: 'yellow' },
  awakeningCores: { icon: '✨', color: 'magenta' },
  skillBooks: { icon: '📚', color: 'cyan' },
  mythicFragments: { icon: '✨', color: 'red' },
  bossTokens: { icon: '🎫', color: 'yellow' },
  lightConeCores: { icon: '🌟', color: 'magenta' },
  relicDust: { icon: '🔩', color: 'gray' },
  divineSigils: { icon: '🐉', color: 'yellow' },
  chests: { icon: '📦', color: 'yellow' },
  potions: { icon: '🧪', color: 'green' },
};

export function printDropsSummary(drops) {
  for (const [key, amount] of Object.entries(drops)) {
    if (!amount || amount <= 0) continue;
    const line = DROP_LINE[key] || { icon: '•', color: 'white' };
    const name = dropLabel(key);
    console.log(`  ${line.icon} ${name} +${chalk[line.color](amount)}`);
  }
}

export async function pressEnterToContinue() {
  await inquirer.prompt([{ type: 'input', name: '_', message: chalk.gray(t('common.pressEnter')) }]);
}
