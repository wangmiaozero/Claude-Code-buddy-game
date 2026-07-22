/**
 * 模拟宇宙 — 祝福选择 UI
 */
import chalk from 'chalk';
import { promptActionMenu, isMainMenuSignal, MAIN_MENU_SIGNAL } from '../../menuUtils.js';
import { formatBlessing, colorPath } from './displayHelpers.js';
import { PATH_META } from '../../../config/paths.config.js';
import { listDifficulties } from '../../../config/simulatedUniverse/difficulty.js';

/**
 * 让玩家从 3 个祝福中选 1 个
 * @returns {{ blessing, signal? }}
 */
export async function promptBlessingPick(choices) {
  if (!choices || choices.length === 0) {
    console.log(chalk.gray('没有可选祝福。'));
    return { blessing: null };
  }
  console.log(chalk.bold.hex('#FFD700')('\n── 获得祝福 ──'));
  console.log(chalk.gray('请选择一个祝福：\n'));

  const menuChoices = choices.map((b, i) => ({
    name: `${i + 1}. ${formatBlessing(b)}`,
    value: i,
  }));

  const pick = await promptActionMenu('选择祝福', menuChoices, { showBack: false });
  if (isMainMenuSignal(pick)) return { signal: MAIN_MENU_SIGNAL };
  if (pick === 'back' || pick == null) return { blessing: choices[0] }; // 默认选第一个
  return { blessing: choices[pick] || choices[0] };
}

/**
 * 命途选择
 */
export async function promptPathSelection() {
  const pathIds = Object.keys(PATH_META);
  console.log(chalk.bold.cyan('\n── 选择命途 ──'));
  console.log(chalk.gray('命途决定你获得的祝福方向和回响技能。\n'));

  const choices = pathIds.map(id => ({
    name: `${colorPath(id)} — ${chalk.gray(PATH_META[id].short)}`,
    value: id,
  }));

  const pick = await promptActionMenu('选择命途', choices, { showBack: true });
  if (isMainMenuSignal(pick)) return { signal: MAIN_MENU_SIGNAL };
  if (pick === 'back') return { signal: 'back' };
  return { pathId: pick };
}

/**
 * 难度选择（必须在命途之前完成）
 */
export async function promptDifficultySelection() {
  const list = listDifficulties();
  console.log(chalk.bold.hex('#FF7F50')('\n── 选择难度 ──'));
  console.log(chalk.gray('难度会真实影响敌人强度、奖励倍率以及祝福/奇物品质档位。\n'));

  const choices = list.map(d => ({
    name: `${chalk.bold(d.label.padEnd(8, ' '))} ${chalk.gray(d.description)}`,
    value: d.id,
  }));

  const pick = await promptActionMenu('选择难度', choices, { showBack: true });
  if (isMainMenuSignal(pick)) return { signal: MAIN_MENU_SIGNAL };
  if (pick === 'back') return { signal: 'back' };
  return { difficultyId: pick };
}
