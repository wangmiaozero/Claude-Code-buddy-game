/**
 * 跃迁主菜单：批量换票、单抽/十连自动补票、主菜单信号 m
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import {
  printWarpHeader,
  charBannerChoices,
  lcBannerChoices,
  upcomingBannerChoices,
} from './warpMenuDisplay.js';
import { UPCOMING_CHAR_BANNERS } from '../../config/warp/warpCatalog.js';
import { POOL_TYPES } from '../../config/warp/warpCatalog.js';
import {
  MAIN_MENU_SIGNAL,
  isMainMenuSignal,
  promptActionMenu,
  withPromptSaveContext,
} from '../menuUtils.js';
import { printDivider } from '../display.js';
import { t } from '../../i18n/index.js';
import { runWarpExchangeFlow } from './warpMenuExchange.js';
import { runWarpPoolFlow } from './warpMenuPool.js';

async function runWarpHistoryFlow(saveData) {
  const hist = saveData.warpHistory || [];
  console.log(chalk.bold(t('warp.hist.recent')));
  if (!hist.length) console.log(chalk.gray(t('warp.noHistory')));
  for (const h of hist.slice(-15).reverse()) {
    const ts = new Date(h.at).toLocaleString();
    console.log(chalk.gray(`${ts} · ${h.poolType} · ${h.count}${t('warp.pullUnit')}`));
    for (const x of h.results || []) {
      const up = x.isUp === true ? 'UP' : x.isOffBanner ? t('warp.offBanner') : '';
      console.log(chalk.white(
        `  · ${x.starLabel || ''} ${x.name || x.templateId || ''} ${x.itemType || ''} ${up}`.trim(),
      ));
    }
  }
  printDivider();
  const nav = await promptActionMenu(chalk.gray(t('warp.hist.nav')), [
    { name: t('warp.hist.back'), value: 'ok' },
  ], { includeBack: false });
  if (isMainMenuSignal(nav)) return { signal: MAIN_MENU_SIGNAL };
  return { signal: null };
}

export async function showWarpMenu(saveData) {
  return withPromptSaveContext(() => saveData, async () => {
    while (true) {
      console.clear();
      printWarpHeader(saveData);

      const act = await promptActionMenu(chalk.gray(t('warp.menuCtx')), [
        { name: t('warp.exchangeLong'), value: 'ex' },
        { name: t('warp.beginnerLong'), value: 'beg' },
        { name: t('warp.standardLong'), value: 'std' },
        new inquirer.Separator(chalk.gray(t('warp.sep.limitedChar'))),
        ...charBannerChoices().map(c => ({ ...c, value: `c:${c.value}` })),
        new inquirer.Separator(chalk.gray(t('warp.sep.limitedLc'))),
        ...lcBannerChoices().map(c => ({ ...c, value: `l:${c.value}` })),
        new inquirer.Separator(chalk.gray(t('warp.sep.upcoming'))),
        ...upcomingBannerChoices(),
        { name: t('warp.historyLong'), value: 'hist' },
      ]);

      if (isMainMenuSignal(act)) return MAIN_MENU_SIGNAL;
      if (act === 'back') return saveData;

      if (act === 'ex') {
        const ex = await runWarpExchangeFlow(saveData);
        if (ex.signal === MAIN_MENU_SIGNAL) return MAIN_MENU_SIGNAL;
        saveData = ex.saveData;
        continue;
      }
      if (act === 'beg') {
        const pr = await runWarpPoolFlow(saveData, POOL_TYPES.beginner);
        if (pr.signal === MAIN_MENU_SIGNAL) return MAIN_MENU_SIGNAL;
        saveData = pr.saveData;
        continue;
      }
      if (act === 'std') {
        const pr = await runWarpPoolFlow(saveData, POOL_TYPES.standard);
        if (pr.signal === MAIN_MENU_SIGNAL) return MAIN_MENU_SIGNAL;
        saveData = pr.saveData;
        continue;
      }
      if (act === 'hist') {
        const hr = await runWarpHistoryFlow(saveData);
        if (hr.signal === MAIN_MENU_SIGNAL) return MAIN_MENU_SIGNAL;
        continue;
      }
      if (String(act).startsWith('c:')) {
        const id = act.slice(2);
        const pr = await runWarpPoolFlow(saveData, POOL_TYPES.limitedChar, { bannerCharId: id });
        if (pr.signal === MAIN_MENU_SIGNAL) return MAIN_MENU_SIGNAL;
        saveData = pr.saveData;
        continue;
      }
      if (String(act).startsWith('upcoming:')) {
        const id = act.slice('upcoming:'.length);
        const banner = UPCOMING_CHAR_BANNERS.find(x => x.id === id);
        console.log('');
        console.log(chalk.bold.hex('#7EC8E3')(`▶ ${banner?.label || id}`));
        console.log(chalk.yellow(`  [${banner?.teaser || t('warp.upcomingDefault')}]  ${chalk.gray(banner?.tagline || '')}`));
        console.log(chalk.gray(`  ${t('warp.upcomingNote')}`));
        const nav = await promptActionMenu(chalk.gray(t('warp.upcomingCtx')), [
          { name: t('warp.hist.back'), value: 'ok' },
        ], { includeBack: false });
        if (isMainMenuSignal(nav)) return MAIN_MENU_SIGNAL;
        continue;
      }
      if (String(act).startsWith('l:')) {
        const id = act.slice(2);
        const pr = await runWarpPoolFlow(saveData, POOL_TYPES.limitedLc, { bannerLcId: id });
        if (pr.signal === MAIN_MENU_SIGNAL) return MAIN_MENU_SIGNAL;
        saveData = pr.saveData;
        continue;
      }
    }
  });
}
