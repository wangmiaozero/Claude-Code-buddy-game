/**
 * 时间轴预告：按「距行动」排序展示即将行动的单位（供编队战 / 单宠战共用）
 */

import { ACTION_THRESHOLD, getTimelineSpeed } from './battleActionTimeline.js';
import { t } from '../i18n/index.js';

/**
 * @param {Array<{ currentHp:number, actionGauge?:number, name?:string }>} units
 * @param {number} max 最多展示几个名字
 */
export function formatUpcomingActors(units, max = 6) {
  const alive = units.filter(u => u && u.currentHp > 0);
  if (alive.length === 0) return '';

  const scored = alive.map(u => {
    const spd = Math.max(1, getTimelineSpeed(u));
    const g = Math.min(ACTION_THRESHOLD, u.actionGauge ?? 0);
    const remaining = (ACTION_THRESHOLD - g) / spd;
    return { u, remaining: Number.isFinite(remaining) ? remaining : 9999 };
  });

  scored.sort((a, b) => a.remaining - b.remaining);
  const names = scored.slice(0, max).map(s => s.u.name || '?');
  return t('battle.upcoming', { names: names.join(' → ') });
}
