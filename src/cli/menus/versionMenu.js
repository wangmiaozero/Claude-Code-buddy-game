/**
 * 版本信息菜单
 * 第一屏仅展示完整「最新版本」说明，避免与历史列表同屏过高需上滚。
 * 历史版本分页时顶部固定简短「最新」摘要条，便于随时看到当前包内最新号。
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import boxen from 'boxen';
import { printDivider } from '../display.js';
import { t } from '../../i18n/index.js';
import { loadPackageJson, loadChangelogJson } from '../../utils/package.js';

/** 历史版本每页条数（与完整最新分屏后单独分页，略小以减轻终端一屏高度） */
const HISTORY_PER_PAGE = 3;

/** 历史页顶部摘要条最大字符（避免占屏过高） */
const COMPACT_SUMMARY_MAX = 96;

function semverCompare(a, b) {
  const pa = String(a).split('.').map(n => parseInt(n, 10) || 0);
  const pb = String(b).split('.').map(n => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const na = pa[i] ?? 0;
    const nb = pb[i] ?? 0;
    if (na !== nb) return na - nb;
  }
  return 0;
}

function printVersionEntry(entry, pkg) {
  const isLatest = entry.version === pkg.version;
  const versionLabel = chalk.bold.yellow(`v${entry.version}`) +
    (isLatest ? chalk.green('  ← 当前') : '') +
    chalk.gray(`  ${entry.date}`);

  console.log(versionLabel);
  console.log(chalk.gray(entry.summary));

  if (entry.features && entry.features.length > 0) {
    console.log(chalk.cyan('\n  新功能：'));
    for (const f of entry.features) {
      console.log(chalk.white(`    · ${f}`));
    }
  }

  if (entry.bugfixes && entry.bugfixes.length > 0) {
    console.log(chalk.green('\n  Bug 修复：'));
    for (const b of entry.bugfixes) {
      console.log(chalk.white(`    · ${b}`));
    }
  }

  printDivider();
}

/** 历史列表页顶：短条，保证不滚屏也能看到当前包内最新版本号与摘要 */
function printCompactLatestStrip(entry, pkg) {
  const isLatest = entry.version === pkg.version;
  const head = chalk.bold.yellow(`v${entry.version}`) +
    (isLatest ? chalk.green('  ← 当前') : '') +
    chalk.gray(`  ${entry.date}`);
  let sum = entry.summary || '';
  if (sum.length > COMPACT_SUMMARY_MAX) {
    sum = sum.slice(0, COMPACT_SUMMARY_MAX) + '（略）';
  }
  console.log(chalk.bold.magenta('  最新版本（摘要）'));
  console.log(`  ${head}`);
  console.log(chalk.gray(`  ${sum}`));
  printDivider();
}

function printHeaderBox(pkg) {
  console.clear();
  console.log(chalk.bold.cyan(`\n${t('title.version')}\n`));
  console.log(boxen(
    chalk.bold(`wangmiao Pet Game`) + '\n' +
    chalk.yellow(`版本：v${pkg.version}`) + '\n' +
    chalk.gray(`包名：${pkg.name}`),
    { padding: 1, borderColor: 'yellow', borderStyle: 'round', title: '当前版本', titleAlignment: 'center' }
  ));
  console.log();
}

export async function showVersionMenu() {
  const pkg = loadPackageJson();
  const changelog = loadChangelogJson();
  const raw = changelog.versions?.length
    ? changelog.versions.filter(x => semverCompare(x.version, pkg.version) <= 0)
    : [];
  /** 时间正序：旧版在上，最新在下（与 changelog.json 一致） */
  const versions = [...raw].sort((a, b) => semverCompare(a.version, b.version));

  if (versions.length === 0) {
    printHeaderBox(pkg);
    console.log(chalk.gray('  暂无版本记录'));
    printDivider();
    await inquirer.prompt([{
      type: 'input',
      name: '_',
      message: chalk.gray(t('common.pressEnterBack')),
    }]);
    return;
  }

  const latestEntry = versions[versions.length - 1];
  const restVersions = versions.slice(0, -1);
  const historyPages = restVersions.length > 0
    ? Math.ceil(restVersions.length / HISTORY_PER_PAGE)
    : 0;

  // ── 第一屏：仅完整最新版本（不与历史同屏） ──
  printHeaderBox(pkg);
  console.log(chalk.bold.magenta('  最新版本'));
  printVersionEntry(latestEntry, pkg);

  if (restVersions.length === 0) {
    await inquirer.prompt([{
      type: 'input',
      name: '_',
      message: chalk.gray(t('common.pressEnterBack')),
    }]);
    return;
  }

  const { first } = await inquirer.prompt([{
    type: 'list',
    name: 'first',
    message: chalk.gray('操作'),
    choices: [
      { name: '查看历史版本', value: 'history' },
      { name: '返回', value: 'back' },
    ],
    pageSize: 10,
  }]);
  if (first === 'back') return;

  // ── 历史版本分页（顶部摘要条 + 列表） ──
  let page = 0;
  while (true) {
    printHeaderBox(pkg);
    printCompactLatestStrip(latestEntry, pkg);

    console.log(chalk.bold.gray(`  历史版本  ${chalk.cyan(`第 ${page + 1}/${historyPages} 页`)}  ${chalk.dim(`（每页 ${HISTORY_PER_PAGE} 条）`)}`));
    console.log();

    const start = page * HISTORY_PER_PAGE;
    const slice = restVersions.slice(start, start + HISTORY_PER_PAGE);
    for (const entry of slice) {
      printVersionEntry(entry, pkg);
    }

    const choices = [];
    if (page < historyPages - 1) {
      choices.push({ name: '下一页', value: 'next' });
    }
    if (page > 0) {
      choices.push({ name: '上一页', value: 'prev' });
    }
    choices.push({ name: '返回完整最新说明', value: 'full' });
    choices.push({ name: '返回', value: 'back' });

    const { nav } = await inquirer.prompt([{
      type: 'list',
      name: 'nav',
      message: chalk.gray('翻页'),
      choices,
      pageSize: 12,
    }]);

    if (nav === 'next') page++;
    else if (nav === 'prev') page--;
    else if (nav === 'full') {
      printHeaderBox(pkg);
      console.log(chalk.bold.magenta('  最新版本'));
      printVersionEntry(latestEntry, pkg);
      const { again } = await inquirer.prompt([{
        type: 'list',
        name: 'again',
        message: chalk.gray('操作'),
        choices: [
          { name: '查看历史版本', value: 'history' },
          { name: '返回', value: 'back' },
        ],
        pageSize: 10,
      }]);
      if (again === 'back') return;
      page = 0;
      continue;
    } else {
      return;
    }
  }
}
