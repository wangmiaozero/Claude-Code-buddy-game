/**
 * 跃迁：批量换票子流程
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { WarpService } from '../../services/warpService.js';
import { CRYSTALS_PER_TICKET } from '../../config/warp/warpCatalog.js';
import { MAIN_MENU_SIGNAL, isMainMenuSignal, promptActionMenu, withPromptSaveContext } from '../menuUtils.js';
import { printDivider } from '../display.js';
import { t } from '../../i18n/index.js';

export async function runWarpExchangeFlow(saveData) {
  const which = await promptActionMenu(chalk.bold(t('warp.ex.title')), [
    { name: t('warp.ex.passName'), value: 'pass' },
    { name: t('warp.ex.specialName'), value: 'special' },
  ]);
  if (isMainMenuSignal(which)) return { saveData, signal: MAIN_MENU_SIGNAL };
  if (which === 'back') return { saveData, signal: null };

  const mode = await promptActionMenu(chalk.bold(t('warp.ex.amount')), [
    { name: t('warp.ex.n1'), value: 1 },
    { name: t('warp.ex.n10'), value: 10 },
    { name: t('warp.ex.custom'), value: 'custom' },
    { name: t('warp.ex.max'), value: 'max' },
  ]);
  if (isMainMenuSignal(mode)) return { saveData, signal: MAIN_MENU_SIGNAL };
  if (mode === 'back') return { saveData, signal: null };

  let count = 0;
  if (mode === 'max') {
    const c = saveData.player.resources.crystals || 0;
    count = Math.floor(c / CRYSTALS_PER_TICKET);
    if (count <= 0) {
      console.log(chalk.red(t('warp.ex.noJade')));
      printDivider();
      return { saveData, signal: null };
    }
  } else if (mode === 'custom') {
    const { n } = await inquirer.prompt([{
      type: 'input',
      name: 'n',
      message: chalk.gray(t('warp.ex.askN')),
      validate: (v) => {
        const x = parseInt(String(v).trim(), 10);
        if (!Number.isFinite(x) || x < 1 || x > 999 || String(x) !== String(v).trim()) return t('warp.ex.badN');
        return true;
      },
      filter: v => {
        const x = parseInt(String(v).trim(), 10);
        return Number.isFinite(x) ? x : 0;
      },
    }]);
    count = n;
    if (!Number.isFinite(count) || count < 1 || count > 999) {
      console.log(chalk.red(t('warp.ex.badInput')));
      printDivider();
      return { saveData, signal: null };
    }
  } else {
    count = mode;
  }

  const r = WarpService.exchangeTicketsBatch(saveData, which, count);
  if (!r.ok) console.log(chalk.red(r.message));
  else console.log(chalk.green(r.message));
  printDivider();
  await withPromptSaveContext(() => r.saveData || saveData, () =>
    inquirer.prompt([{ type: 'input', name: '_', message: chalk.gray(t('warp.ex.back')) }]));
  return { saveData: r.saveData || saveData, signal: null };
}
