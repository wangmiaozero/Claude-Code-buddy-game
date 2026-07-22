/**
 * CLI 显示工具 - 颜色、表格、Banner 等
 */

import chalk from 'chalk';
import boxen from 'boxen';
import Table from 'cli-table3';
import figlet from 'figlet';
import { RARITY, MAX_STAMINA } from '../config/game.config.js';
import { getElementLabel } from '../config/elements.config.js';
import { PET_TEMPLATES } from '../config/pets.config.js';
import { isWarpLanePet, getPetRarityDisplayName } from '../utils/petDisplayRarity.js';
import { getPathForSpecies, getPathLabel } from '../config/paths.config.js';
import { getPetAscii } from '../config/petAscii.config.js';
import { calcLevelFromExpForPet } from '../core/experience.js';
import { calcAllStats } from '../core/stats.js';
import { getUnitSubLabel, isCharacterTemplate } from '../utils/seriesLabel.js';
import { t } from '../i18n/index.js';
import { getDisplayUnitName } from '../i18n/displayUnits.js';

export { printBattleLog } from './battleLog.js';

// ===== 稀有度颜色 =====
export const RARITY_COLORS = {
  common: chalk.gray,
  rare: chalk.green,
  sr: chalk.blue,
  epic: chalk.magenta,
  legendary: chalk.hex('#FF8C00'),
  mythic: chalk.hex('#FF0000'),
};

export function colorRarity(rarity, text) {
  const fn = RARITY_COLORS[rarity] || chalk.white;
  return fn(text || t(`rarity.${rarity}`));
}

/** 跃迁角色显示「限定」（金色），其余走原稀有度色 */
export function colorPetRarity(pet) {
  const label = getPetRarityDisplayName(pet);
  if (isWarpLanePet(pet)) {
    return chalk.hex('#D4AF37')(label);
  }
  const fn = RARITY_COLORS[pet.rarity] || chalk.white;
  return fn(label);
}

// ===== 元素颜色 =====
const ELEMENT_CHALK = {
  fire: chalk.hex('#FF4500'),
  water: chalk.hex('#1E90FF'),
  ice: chalk.hex('#87CEEB'),
  wind: chalk.hex('#90EE90'),
  thunder: chalk.hex('#FFD700'),
  light: chalk.hex('#FFFACD').bgBlack,
  dark: chalk.hex('#DA70D6'),
  physical: chalk.hex('#C0C0C0'),
  quantum: chalk.hex('#E066FF'),
  imaginary: chalk.hex('#D4AF37'),
};

export function colorElement(element) {
  const fn = ELEMENT_CHALK[element] || chalk.white;
  return fn(getElementLabel(element));
}

// ===== 心情颜色 =====
const MOOD_CHALK = {
  excited: chalk.hex('#FF69B4'),
  happy: chalk.yellow,
  calm: chalk.cyan,
  tired: chalk.gray,
  sad: chalk.blue,
};

export function colorMood(mood) {
  const fn = MOOD_CHALK[mood] || chalk.white;
  return fn(t(`mood.${mood}`));
}

// ===== 游戏 Banner =====
export function printBanner() {
  try {
    const text = figlet.textSync('wangmiao Pet Game', { font: 'Standard' });
    console.log(chalk.hex('#FF8C00')(text));
  } catch {
    console.log(chalk.hex('#FF8C00').bold('=== wangmiao Pet Game ==='));
  }
  console.log(chalk.gray(`  ${t('banner.tagline')}\n`));
}

// ===== 宠物 ASCII 图 =====
export function printPetAscii(pet) {
  const lines = getPetAscii(pet.speciesId);
  const elementFn = ELEMENT_CHALK[pet.element] || chalk.white;
  const maxLen = Math.max(...lines.map(l => l.length));
  const pad = ' '.repeat(Math.max(0, Math.floor((40 - maxLen) / 2)));
  lines.forEach(line => console.log(pad + elementFn(line)));
}

// ===== 宠物信息卡片 =====
export function printPetCard(pet, options = {}) {
  const { showAscii = true } = options;
  if (showAscii) {
    printPetAscii(pet);
  }

  const template = PET_TEMPLATES[pet.speciesId];
  const pathId = pet.battlePath || getPathForSpecies(pet.speciesId);
  const { level, currentExp, neededExp, progress } = calcLevelFromExpForPet(pet);
  const stats = calcAllStats(template.baseStats, level, pet.rarity);

  const progressBar = makeProgressBar(progress, 20);

  const lines = [
    `${chalk.bold(t('display.name'))}: ${chalk.cyan(getDisplayUnitName(pet))}  ${chalk.gray(`(${template.name})`)}`,
    `${chalk.bold(t('display.path'))}: ${chalk.magenta(getPathLabel(pathId))}`,
    `${chalk.bold(t('display.rarity'))}: ${colorPetRarity(pet)}  ${chalk.bold(t('display.element'))}: ${colorElement(pet.element)}`,
    `${chalk.bold(t('display.level'))}: ${chalk.yellow(`Lv.${level}`)}  ${chalk.gray(`${currentExp}/${neededExp === Infinity ? 'MAX' : neededExp} EXP`)}`,
    `  ${progressBar}`,
    `${chalk.bold(t('display.mood'))}: ${colorMood(pet.mood)}  ${isCharacterTemplate(template) ? '' : `${chalk.bold(t('display.personality'))}: ${chalk.cyan(getUnitSubLabel(pet, template, PERSONALITY_NAMES))}`}`,
    `${chalk.bold(t('display.intimacy'))}: ${chalk.magenta(pet.intimacy || 0)}  ${chalk.bold(t('display.loyalty'))}: ${chalk.blue(pet.loyalty || 0)}`,
    `${chalk.bold(t('display.days'))}: ${chalk.green(pet.companionDays || 0)} ${t('common.day')}`,
    '',
    chalk.bold(t('display.statsTitle')),
    `HP: ${chalk.red(stats.hp)}  ATK: ${chalk.yellow(stats.atk)}  DEF: ${chalk.blue(stats.def)}  SPD: ${chalk.green(stats.spd)}`,
    `${t('display.critRate')}: ${chalk.hex('#FF69B4')(stats.crit + '%')}  ${t('display.critDmg')}: ${chalk.hex('#FF8C00')(stats.critDmg + '%')}`,
    '',
    chalk.bold(t('display.talentsTitle')),
    pet.talents?.map(talent => `  · ${chalk.cyan(talent.name)}: ${chalk.gray(talent.description)}`).join('\n') || `  ${t('display.none')}`,
  ];

  console.log(boxen(lines.join('\n'), {
    title: `✦ ${getDisplayUnitName(pet)} ✦`,
    titleAlignment: 'center',
    padding: 1,
    borderColor: isWarpLanePet(pet) ? 'yellow'
      : pet.rarity === RARITY.MYTHIC ? 'red' : pet.rarity === RARITY.LEGENDARY ? 'yellow' : 'cyan',
    borderStyle: 'round',
  }));
}

// ===== 资源显示 =====
export function printResources(resources) {
  const r = resources;
  console.log(
    chalk.bold(`${t('display.inventory')}：`) +
    `💰 ${t('res.gold')} ${chalk.yellow(r.gold || 0)}  ` +
    `🍖 ${t('res.food')} ${chalk.green(r.food || 0)}  ` +
    `📋 ${t('res.trainingTickets')} ${chalk.cyan(r.trainingTickets || 0)}  ` +
    `⚡ ${t('res.stamina')} ${chalk.blue(r.stamina || 0)}/${MAX_STAMINA}  ` +
    `💎 ${t('res.crystals')} ${chalk.magenta(r.crystals || 0)}`
  );
}

// ===== 进度条 =====
export function makeProgressBar(progress, width = 20) {
  const filled = Math.floor(progress * width);
  const empty = width - filled;
  const bar = chalk.green('█'.repeat(filled)) + chalk.gray('░'.repeat(empty));
  return `[${bar}] ${Math.floor(progress * 100)}%`;
}

// ===== 分隔线 =====
export function printDivider(char = '─', width = 50) {
  console.log(chalk.gray(char.repeat(width)));
}

// ===== 成功/失败消息 =====
export function printSuccess(msg) {
  console.log(chalk.green('✓ ' + msg));
}

export function printError(msg) {
  console.log(chalk.red('✗ ' + msg));
}

export function printInfo(msg) {
  console.log(chalk.cyan('ℹ ' + msg));
}

export function printWarning(msg) {
  console.log(chalk.yellow('⚠ ' + msg));
}

// ===== 升级提示 =====
export function printLevelUp(petName, oldLevel, newLevel) {
  console.log(boxen(
    chalk.yellow.bold(`${t('display.levelUpTitle', { name: petName })}\n`) +
    chalk.white(`${oldLevel} → ${newLevel} ${t('display.levelUnit')}`),
    { padding: 1, borderColor: 'yellow', borderStyle: 'double' }
  ));
}

// ===== 进化提示 =====
export function printEvolution(petName, oldRarity, newRarity) {
  const oldColor = RARITY_COLORS[oldRarity] || chalk.white;
  const newColor = RARITY_COLORS[newRarity] || chalk.white;
  console.log(boxen(
    chalk.bold(`${t('display.evolutionTitle', { name: petName })}\n`) +
    `${oldColor(t(`rarity.${oldRarity}`))} → ${newColor(t(`rarity.${newRarity}`))}`,
    { padding: 1, borderColor: 'magenta', borderStyle: 'double' }
  ));
}

// ===== 宠物说话气泡 =====
export function printPetSpeech(petName, message) {
  console.log(boxen(
    chalk.cyan(`${t('display.speechTitle', { name: petName })}\n`) + chalk.white(`"${message}"`),
    { padding: 1, borderColor: 'cyan', borderStyle: 'round' }
  ));
}
