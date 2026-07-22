/**
 * 宠物工具技能服务
 * 提供：查看时间、计算器、股票行情
 */

import iconv from 'iconv-lite';
import chalk from 'chalk';
import boxen from 'boxen';
import Table from 'cli-table3';
import { getTimeOfDay } from '../utils/time.js';

// ── 股票代码规范化 ──────────────────────────────────────────────────────────

/**
 * 将用户输入的代码规范化为腾讯 API 格式
 * 纯6位数字：6/9开头 → sh前缀，其余 → sz前缀
 */
export function parseStockCode(input) {
  let code = (input || '').trim().toLowerCase();
  if (/^\d{6}$/.test(code)) {
    code = (code.startsWith('6') || code.startsWith('9')) ? `sh${code}` : `sz${code}`;
  }
  return code;
}

// ── 股票行情获取 ────────────────────────────────────────────────────────────

/**
 * 从腾讯行情 API 拉取单只股票数据
 * @param {string} code - 规范化后的代码，如 sh600009
 * @returns {object|null} 解析后的行情字段数组，失败返回 null
 */
export async function fetchStock(code) {
  const url = `https://qt.gtimg.cn/q=${code}&_=${Date.now()}`;
  const res = await fetch(url);
  const buf = Buffer.from(await res.arrayBuffer());
  const text = iconv.decode(buf, 'gbk');
  const match = text.match(/="([^"]*)"/);
  if (!match || !match[1]) return null;
  return match[1].split('~');
}

// ── 股票行情渲染 ────────────────────────────────────────────────────────────

const UP   = chalk.red;
const DOWN = chalk.green;
const DIM  = chalk.gray;
const LBL  = chalk.cyan;

function formatTime(s) {
  return s?.replace(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/, '$1-$2-$3 $4:$5:$6') || '—';
}

/**
 * 将行情字段数组渲染为终端字符串（buddy 风格）
 */
export function renderStock(parts) {
  const change = parseFloat(parts[31]);
  const isUp   = change > 0;
  const isDown = change < 0;
  const color  = isUp ? UP : isDown ? DOWN : chalk.white;

  const lines = [];

  // 1. 标题卡片
  const header = [
    `${chalk.bold.yellow(parts[1])}  ${DIM('(' + parts[2] + ')')}`,
    `${color.bold('当前  ' + parts[3])}   ${color((isUp ? '+' : '') + parts[31] + '  (' + parts[32] + '%)')}`,
    `${DIM('更新：' + formatTime(parts[30]))}`,
  ].join('\n');

  lines.push(boxen(header, {
    padding: { top: 0, bottom: 0, left: 2, right: 2 },
    margin: { top: 1, bottom: 0 },
    borderStyle: 'round',
    borderColor: isUp ? 'red' : isDown ? 'green' : 'gray',
  }));

  // 2. 核心行情（两列）
  const infoTable = new Table({
    chars: { mid: '', 'left-mid': '', 'mid-mid': '', 'right-mid': '' },
    style: { 'padding-left': 2, 'padding-right': 2 },
  });
  infoTable.push(
    [DIM('今开'), parts[5],              DIM('最高'),   UP(parts[33])],
    [DIM('昨收'), parts[4],              DIM('最低'),   DOWN(parts[34])],
    [DIM('成交量'), parts[6] + ' 手',   DIM('成交额'), parts[37] + ' 万'],
    [DIM('涨停'), UP(parts[47] || '—'), DIM('跌停'),   DOWN(parts[48] || '—')],
    [DIM('换手率'), parts[38] + '%',    DIM('振幅'),   parts[43] + '%'],
    [DIM('总市值'), parts[45] + ' 亿',  DIM('流通市值'), parts[44] + ' 亿'],
    [DIM('市盈率'), parts[39] || '—',   DIM('市净率'), parts[46] || '—'],
  );
  lines.push(infoTable.toString());

  // 3. 五档盘口
  lines.push(`\n ${chalk.bold('📊 盘口五档')}`);
  const volIdxs = [10, 12, 14, 16, 18, 20, 22, 24, 26, 28];
  const maxV = Math.max(...volIdxs.map(i => parseFloat(parts[i]) || 0), 1);
  const bar = (label, price, vol, c) =>
    ` ${LBL(label.padEnd(4))} ${c((price || '—').padEnd(8))} ${c('█'.repeat(Math.round((parseFloat(vol) / maxV) * 20)).padEnd(20, '░'))} ${vol || 0}`;

  [28, 26, 24, 22, 20].forEach((i, idx) => lines.push(bar(`卖${5 - idx}`, parts[i - 1], parts[i], DOWN)));
  lines.push(DIM(' ─────────────────────────────────────────'));
  [9, 11, 13, 15, 17].forEach((i, idx) => lines.push(bar(`买${idx + 1}`, parts[i], parts[i + 1], UP)));

  return lines.join('\n');
}

// ── 时间 ────────────────────────────────────────────────────────────────────

const TIME_GREETINGS = {
  morning: [
    '早上好！新的一天开始了，今天也要元气满满哦！',
    '早安～阳光正好，是个好日子！',
  ],
  afternoon: [
    '下午好！记得喝水休息哦～',
    '午后时光，要不要一起打个盹？',
  ],
  evening: [
    '傍晚了，今天辛苦了！',
    '夕阳好美，和你一起看真好～',
  ],
  night: [
    '夜深了，要注意休息哦，我会守护你的！',
    '月亮好圆，今晚适合聊天～',
  ],
};

/**
 * 生成当前时间展示（含宠物问候语）
 * @param {string} petName
 * @returns {string} 渲染好的字符串
 */
export function renderTime(petName) {
  const now = new Date();
  const timeStr = now.toLocaleTimeString('zh-CN', { hour12: false });
  const dateStr = now.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
  const period = getTimeOfDay();
  const greetings = TIME_GREETINGS[period] || TIME_GREETINGS.morning;
  const greeting = greetings[Math.floor(Math.random() * greetings.length)];

  const content = [
    `${chalk.bold.yellow('🕐  ' + timeStr)}`,
    `${chalk.gray(dateStr)}`,
    ``,
    `${chalk.cyan(petName + ' 说：')} ${chalk.white('"' + greeting + '"')}`,
  ].join('\n');

  return boxen(content, {
    title: '── 当前时间 ──',
    titleAlignment: 'center',
    padding: { top: 0, bottom: 0, left: 2, right: 2 },
    borderStyle: 'round',
    borderColor: 'yellow',
  });
}

// ── 计算器 ──────────────────────────────────────────────────────────────────

/**
 * 安全地计算数学表达式（仅允许数字和运算符）
 * @param {string} expr
 * @returns {{ result: number|null, error: string|null }}
 */
export function calculate(expr) {
  const sanitized = expr.replace(/\s/g, '');
  if (!/^[\d+\-*/().%^]+$/.test(sanitized)) {
    return { result: null, error: '只支持数字和运算符 + - * / ( ) %' };
  }
  try {
    // eslint-disable-next-line no-new-func
    const result = Function('"use strict"; return (' + sanitized + ')')();
    if (!Number.isFinite(result)) return { result: null, error: '计算结果无效（如除以零）' };
    return { result, error: null };
  } catch {
    return { result: null, error: '表达式格式有误' };
  }
}
