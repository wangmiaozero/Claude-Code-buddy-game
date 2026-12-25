/**
 * 跃迁：选池后的单抽/十连与结果展示
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { WarpService } from '../../services/warpService.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, promptActionMenu, withPromptSaveContext } from '../menuUtils.js';
import { printDivider } from '../display.js';
import {
  printImmediatePullResults,
  printPostPullWarpSummary,
  resolveWarpPoolLabel,
} from './warpMenuDisplay.js';
import { t } from '../../i18n/index.js';

async function pressEnter() {
  await inquirer.prompt([{ type: 'input', name: '_', message: chalk.gray(t('warp.ex.back')) }]);
}

export async function runWarpPoolFlow(saveData, poolType, opts = {}) {
  console.log(chalk.bold.cyan(
    '\n' + t('warp.pool.subtitle', { label: resolveWarpPoolLabel(poolType, opts) }),
  ));
  const countAction = await promptActionMenu(chalk.gray(t('warp.pool.sub')), [
    { name: t('warp.pool.single'), value: 1 },
    { name: t('warp.pool.ten'), value: 10 },
  ]);
  if (isMainMenuSignal(countAction)) return { saveData, signal: MAIN_MENU_SIGNAL };
  if (countAction === 'back') return { saveData, signal: null };

  const r = WarpService.pull(saveData, poolType, { ...opts, count: countAction });
  if (!r.ok) {
    console.log(chalk.red(r.message));
    printDivider();
    await pressEnter();
    return { saveData, signal: null };
  }
  for (const line of r.lines) console.log(chalk.white(line));
  printImmediatePullResults(r.results, poolType, r.ticketPayment, opts);
  printPostPullWarpSummary(r.saveData, poolType, opts);
  printDivider();
  await withPromptSaveContext(() => r.saveData, pressEnter);
  return { saveData: r.saveData, signal: null };
}
