/**
 * 跃迁菜单展示与文案
 */

import chalk from 'chalk';
import { t } from '../../i18n/index.js';
import { mergeWarpState } from '../../services/warpService.js';
import {
  CRYSTALS_PER_TICKET,
  LIMITED_CHAR_BANNERS,
  LIMITED_LC_BANNERS,
  POOL_TYPES,
  UPCOMING_CHAR_BANNERS,
} from '../../config/warp/warpCatalog.js';

export function printWarpHeader(saveData) {
  const r = saveData.player.resources;
  const ws = mergeWarpState(saveData.warpState);
  console.log(chalk.bold.cyan(`\n${t('warp.ui.headerTitle')}\n`));
  console.log(
    chalk.gray(t('warp.ui.crystals') + ' ') + chalk.magenta(r.crystals || 0) +
    chalk.gray('  ·  ' + t('warp.ui.pass') + ' ') + chalk.cyan(r.starRailPass || 0) +
    chalk.gray('  ·  ' + t('warp.ui.special') + ' ') + chalk.yellow(r.starRailSpecialPass || 0)
  );
  console.log(chalk.gray(t('warp.ui.exchangeLine', { n: CRYSTALS_PER_TICKET })));
  console.log('');
  const b = ws.beginner;
  if (b.completed) {
    console.log(chalk.gray(t('warp.ui.beginnerDone')));
  } else {
    console.log(chalk.green(t('warp.ui.beginnerLine', { used: b.pullsUsed, p5: b.pity5 })));
  }
  const s = ws.standard;
  console.log(chalk.gray(t('warp.ui.standardPity', { p4: s.pity4, p5: s.pity5 })));
  const c = ws.limitedChar;
  console.log(chalk.yellow(
    t('warp.ui.limCharPity', { p4: c.pity4, p5: c.pity5 }) +
    (c.guaranteeNext ? chalk.red.bold(t('warp.ui.yes')) : t('warp.ui.no')),
  ));
  const l = ws.limitedLc;
  console.log(chalk.magenta(
    t('warp.ui.limLcPity', { p4: l.pity4, p5: l.pity5 }) +
    (l.guaranteeNext ? chalk.red.bold(t('warp.ui.yes')) : t('warp.ui.no')),
  ));
  printUpcomingBannerBoard();
  console.log('');
}

/** 下期卡池预告（仅展示，不可抽） */
export function printUpcomingBannerBoard() {
  if (!UPCOMING_CHAR_BANNERS.length) return;
  console.log('');
  console.log(chalk.bold.hex('#7EC8E3')(t('warp.ui.nextBoardTop')));
  for (const b of UPCOMING_CHAR_BANNERS) {
    const line1 = `│ ${chalk.bold.white(b.label.padEnd(14, ' '))} ${chalk.yellow(`[${b.teaser}]`)}`;
    const line2 = b.tagline ? `│   ${chalk.gray(b.tagline)}` : '';
    console.log(line1);
    if (line2) console.log(line2);
  }
  console.log(chalk.bold.hex('#7EC8E3')(t('warp.ui.nextBoardBot')));
  console.log(chalk.gray(t('warp.ui.nextNote')));
}

export function upcomingBannerChoices() {
  return UPCOMING_CHAR_BANNERS.map(b => ({
    name: `  🔒 ${b.label}  ${chalk.yellow(`[${b.teaser}]`)}`,
    value: `upcoming:${b.id}`,
  }));
}

export function charBannerChoices() {
  return LIMITED_CHAR_BANNERS.map(b => ({
    name: t('warp.ui.choiceUp', { label: b.label }),
    value: b.id,
  }));
}

export function lcBannerChoices() {
  return LIMITED_LC_BANNERS.map(b => ({
    name: t('warp.ui.choiceUp', { label: b.label }),
    value: b.id,
  }));
}

export function resolveWarpPoolLabel(poolType, opts = {}) {
  const d = t('warp.ui.dash');
  if (poolType === POOL_TYPES.beginner) return t('warp.ui.pool.beginner');
  if (poolType === POOL_TYPES.standard) return t('warp.ui.pool.standard');
  if (poolType === POOL_TYPES.limitedChar) {
    const b = LIMITED_CHAR_BANNERS.find(x => x.id === opts.bannerCharId);
    return t('warp.ui.pool.limChar', { label: b?.label || opts.bannerCharId || d });
  }
  if (poolType === POOL_TYPES.limitedLc) {
    const b = LIMITED_LC_BANNERS.find(x => x.id === opts.bannerLcId);
    return t('warp.ui.pool.limLc', { label: b?.label || opts.bannerLcId || d });
  }
  return poolType;
}

function formatDupNote(r) {
  const k = r.kind;
  if (k === 'pet_dup') return chalk.yellow(t('warp.ui.dup.eidolon', { n: r.eidolon ?? '?' }));
  if (k === 'lc_dup') return chalk.yellow(t('warp.ui.dup.superimpose'));
  if (k === 'lc_full') return chalk.yellow(t('warp.ui.dup.fullDust'));
  return '';
}

function formatUpTag(r) {
  if (r.isUp === true) return chalk.green.bold(t('warp.ui.tagUp'));
  if (r.isOffBanner) return chalk.magenta.bold(t('warp.ui.tagOff'));
  if (r.isUp === false) return chalk.gray(t('warp.ui.tagDash'));
  return chalk.gray(t('warp.ui.tagStandard'));
}

function printTierBlock(title, lineColor, rows) {
  if (!rows.length) return;
  console.log(lineColor('\n' + t('warp.ui.tierBlock', { tier: title, n: rows.length })));
  for (const r of rows) {
    const nm = r.name || r.templateId || '?';
    const line = [
      chalk.bold(r.starLabel || ''),
      chalk.white(nm),
      chalk.cyan(r.itemType || ''),
      formatUpTag(r),
      formatDupNote(r),
    ].filter(Boolean).join('  ');
    console.log(`  ${line}`);
    if (r.guaranteeFlipped) {
      console.log(chalk.gray(t('warp.ui.guaranteeFlip')));
    }
  }
}

function printDupBlock(results) {
  const dups = results.filter(r => r.kind === 'pet_dup' || r.kind === 'lc_dup' || r.kind === 'lc_full');
  if (!dups.length) return;
  console.log(chalk.bold.yellow('\n' + t('warp.ui.dupSettle')));
  for (const r of dups) {
    const nm = r.name || r.templateId || '?';
    const tag = r.kind === 'pet_dup'
      ? t('warp.ui.dup.eidolon', { n: r.eidolon ?? '?' })
      : r.kind === 'lc_dup'
        ? t('warp.ui.dup.superimpose')
        : t('warp.ui.dup.fullDust');
    console.log(`  ${chalk.bold(r.starLabel || '')}  ${chalk.white(nm)}  ${chalk.cyan(r.itemType || '')}  ${chalk.yellow(tag)}`);
  }
}

/** 大保底切换 / 5★ UP / 歪 等关键事件概览 */
function printHighlights(results, poolType) {
  const fiveStars = results.filter(r => r.tier === 5);
  const flips = results.filter(r => r.guaranteeFlipped);
  if (!fiveStars.length && !flips.length) return;
  console.log(chalk.bold.hex('#FFD700')('\n' + t('warp.ui.highlights')));
  for (const r of fiveStars) {
    const nm = r.name || r.templateId || '?';
    let tag = '';
    if (r.isUp === true) tag = chalk.green.bold(t('warp.ui.upHit'));
    else if (r.isOffBanner) tag = chalk.magenta.bold(t('warp.ui.upMiss'));
    else tag = chalk.gray(t('warp.ui.fiveGeneric'));
    console.log(`  · ${tag}  ${chalk.bold(r.starLabel || '')} ${chalk.white(nm)} ${chalk.cyan(r.itemType || '')}`);
  }
  if (poolType === POOL_TYPES.limitedChar || poolType === POOL_TYPES.limitedLc) {
    for (const r of flips) {
      const before = r.guaranteeNextBefore ? t('warp.ui.pityHard') : t('warp.ui.pityNormal');
      const after = r.guaranteeNextAfter ? t('warp.ui.pityHard') : t('warp.ui.pityNormal');
      console.log(chalk.gray(t('warp.ui.pityState', { before, after })));
    }
  }
}

/** 当次抽卡终端展示（分档 + UP/歪 + 重复结算 + 关键事件） */
export function printImmediatePullResults(results, poolType, ticketPayment, opts = {}) {
  if (!results?.length) return;
  const label = resolveWarpPoolLabel(poolType, opts);
  console.log(chalk.bold.magenta('\n' + t('warp.ui.pullHeader')));
  console.log(chalk.gray(t('warp.ui.pullPool', { label, n: results.length })));
  if (ticketPayment?.needBuy > 0) {
    console.log(chalk.gray(
      t('warp.ui.pullJadeBuy', {
        buy: ticketPayment.needBuy,
        cost: ticketPayment.crystalsCost,
        inv: ticketPayment.useTickets,
      }),
    ));
  } else if (ticketPayment?.useTickets > 0) {
    console.log(chalk.gray(t('warp.ui.pullTickets', { n: ticketPayment.useTickets })));
  }
  if (poolType === POOL_TYPES.limitedChar || poolType === POOL_TYPES.limitedLc) {
    console.log(chalk.gray(t('warp.ui.limitedRule')));
  }
  const by5 = results.filter(r => r.tier === 5);
  const by4 = results.filter(r => r.tier === 4);
  const by3 = results.filter(r => r.tier === 3);
  printTierBlock('5★', s => chalk.hex('#FFD700')(s), by5);
  printTierBlock('4★', s => chalk.magenta(s), by4);
  printTierBlock('3★', s => chalk.gray(s), by3);
  printDupBlock(results);
  printHighlights(results, poolType);
  console.log();
}

/** 抽卡后保底摘要（含当前池与共享保底分区） */
export function printPostPullWarpSummary(saveData, poolType, opts = {}) {
  const ws = mergeWarpState(saveData.warpState);
  const b = ws.beginner;
  const s = ws.standard;
  const c = ws.limitedChar;
  const l = ws.limitedLc;
  const currentLabel = resolveWarpPoolLabel(poolType, opts);
  console.log(chalk.bold.cyan('\n' + t('warp.ui.postSummary')));
  console.log(chalk.gray(t('warp.ui.currentPool', { label: currentLabel })));
  const begLine = b.completed
    ? t('warp.ui.begStatusDone')
    : t('warp.ui.begStatus', {
      u: b.pullsUsed,
      p5: b.pity5,
      left: Math.max(0, 50 - (b.pullsUsed || 0)),
    });
  console.log(chalk.green(t('warp.ui.postBeg', { line: begLine })));
  console.log(chalk.white(t('warp.ui.postStd', { p4: s.pity4, p5: s.pity5 })));
  console.log(chalk.yellow(
    t('warp.ui.postLimC', { p4: c.pity4, p5: c.pity5 }) +
    (c.guaranteeNext ? chalk.red.bold(t('warp.ui.yes')) : t('warp.ui.no')),
  ));
  console.log(chalk.magenta(
    t('warp.ui.postLimL', { p4: l.pity4, p5: l.pity5 }) +
    (l.guaranteeNext ? chalk.red.bold(t('warp.ui.yes')) : t('warp.ui.no')),
  ));
  const r = saveData.player.resources || {};
  console.log(chalk.gray(
    t('warp.ui.resLine', { j: r.crystals || 0, p: r.starRailPass || 0, s: r.starRailSpecialPass || 0 }),
  ));
}
