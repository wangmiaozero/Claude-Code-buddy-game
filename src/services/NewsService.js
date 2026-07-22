/**
 * 宠物工具技能：新闻热搜
 */

import chalk from 'chalk';
import boxen from 'boxen';
import Table from 'cli-table3';
import { CODELIFE_PRESETS, NEWS_PLATFORM_ORDER } from '../config/codelife.config.js';
import { fetchCodeLifeData, getCodeLifeLabel } from './CodeLifeService.js';
import { t } from '../i18n/index.js';

function deriveTopicTitle(row) {
  const title = String(row?.title || '')
    .replace(/\|/g, '｜')
    .replace(/[\r\n]+/g, ' ')
    .trim();

  if (title) return title;

  const link = String(row?.link || '').trim();
  if (!link) return '—';

  try {
    if (link.includes('douyin.com/search/')) {
      const match = link.match(/\/search\/([^?#/]+)/);
      if (match?.[1]) return decodeURIComponent(match[1]);
    }

    const url = new URL(link);
    const keyword = url.searchParams.get('wd') || url.searchParams.get('q');
    if (keyword) return decodeURIComponent(keyword);
  } catch {
    // Ignore malformed URL and fall back to raw link.
  }

  return link.length > 42 ? `${link.slice(0, 41)}${t('news.ellipsis')}` : link;
}

function truncateText(input, maxLength) {
  const chars = Array.from(String(input));
  if (chars.length <= maxLength) return input;
  return `${chars.slice(0, maxLength - 1).join('')}${t('news.ellipsis')}`;
}

function formatHotValue(input) {
  if (input == null) return '—';

  const text = String(input).trim();
  return text ? text : '—';
}

export function normalizeNewsPlatform(platform) {
  if (!platform) return NEWS_PLATFORM_ORDER[0];

  const normalized = String(platform).trim().toLowerCase();
  if (NEWS_PLATFORM_ORDER.includes(normalized)) return normalized;

  throw new Error(t('news.platformError', { platforms: NEWS_PLATFORM_ORDER.join(' / ') }));
}

export function getNewsPlatformLabel(platform) {
  return getCodeLifeLabel(platform);
}

export async function fetchNewsList(platform) {
  return fetchCodeLifeData(normalizeNewsPlatform(platform));
}

export function renderNewsList(rows, title) {
  const table = new Table({
    head: [chalk.cyan('#'), chalk.cyan(t('news.colTitle')), chalk.cyan(t('news.colHot'))],
    colWidths: [6, 48, 20],
    wordWrap: true,
    style: {
      head: [],
      border: ['gray'],
    },
  });

  for (const row of rows || []) {
    table.push([
      String(row.index ?? '—'),
      truncateText(deriveTopicTitle(row), 44),
      formatHotValue(row.hotValue),
    ]);
  }

  const header = boxen(
    [
      chalk.bold.yellow(`🔥 ${title}`),
      chalk.gray(t('news.count', { n: (rows || []).length })),
    ].join('\n'),
    {
      padding: { top: 0, bottom: 0, left: 2, right: 2 },
      borderStyle: 'round',
      borderColor: 'red',
      margin: { top: 1, bottom: 0 },
    }
  );

  return `${header}\n${table.toString()}`;
}

export { NEWS_PLATFORM_ORDER, CODELIFE_PRESETS };
