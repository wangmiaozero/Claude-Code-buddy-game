/**
 * 行动值时间轴：速度越高，行动值推进越快，同一日志窗口内可多次行动
 */

import { applyBuffs } from './stats.js';
import { t } from '../i18n/index.js';

export const ACTION_THRESHOLD = 10000;

export function getTimelineSpeed(unit) {
  const base = unit.spd || 1;
  const buffed = applyBuffs({ spd: base }, [...(unit.buffs || []), ...(unit.debuffs || [])]).spd;
  return Math.max(1, Math.floor(buffed));
}

/**
 * 推进时间轴并选出下一个行动者；返回推进量用于日志
 * @param {{ actionKind?: 'main'|'extra'|'re_action' }} [options]
 */
export function advanceTimelineAndPickActor(units, options = {}) {
  const alive = units.filter(u => u.currentHp > 0);
  if (alive.length === 0) return { actor: null, deltaVirtual: 0, logs: [] };

  let minT = Infinity;
  for (const u of alive) {
    const spd = getTimelineSpeed(u);
    const g = u.actionGauge ?? 0;
    const t = (ACTION_THRESHOLD - g) / spd;
    if (t < minT) minT = t;
  }
  if (!Number.isFinite(minT) || minT < 0) minT = 0;

  for (const u of alive) {
    const spd = getTimelineSpeed(u);
    u.actionGauge = (u.actionGauge ?? 0) + spd * minT;
  }

  const ready = alive.filter(u => u.actionGauge >= ACTION_THRESHOLD - 1e-6);
  ready.sort((a, b) => {
    const ds = getTimelineSpeed(b) - getTimelineSpeed(a);
    if (ds !== 0) return ds;
    if (a.isPlayer !== b.isPlayer) return a.isPlayer ? -1 : 1;
    return (a.name || '').localeCompare(b.name || '');
  });

  const actor = ready[0];
  actor.actionGauge -= ACTION_THRESHOLD;
  const overflow = actor.actionGauge > 0;
  const spd = getTimelineSpeed(actor);
  const deltaApprox = minT * spd;
  const kind = options.actionKind || 'main';
  const kindLabel = kind === 'extra'
    ? t('battle.tl.extra')
    : kind === 're_action'
      ? t('battle.tl.reAction')
      : t('battle.tl.main');

  const logs = [
    t('battle.tl.advance', {
      kind: kindLabel,
      name: actor.name,
      ov: overflow ? t('battle.tl.overflow') : t('battle.tl.emptyOverflow'),
      d: deltaApprox.toFixed(0),
      spd,
    }),
  ];
  return { actor, deltaVirtual: minT, logs };
}

export function formatTimelineSnapshot(units) {
  const parts = units
    .filter(u => u.currentHp > 0)
    .map(u => {
      const g = Math.min(ACTION_THRESHOLD, Math.round(u.actionGauge ?? 0));
      const spd = getTimelineSpeed(u);
      return t('battle.snapshot.unit', { name: u.name, g, th: ACTION_THRESHOLD, spd });
    });
  return parts.length ? t('battle.tl.snapshot', { parts: parts.join('  |  ') }) : '';
}

/** 行动提前（拉条）：增加行动值进度 */
export function applyActionForward(unit, ratio, logs = null) {
  const r = Math.max(0, Math.min(0.95, ratio));
  const before = unit.actionGauge ?? 0;
  unit.actionGauge = Math.min(ACTION_THRESHOLD * 0.99, before + ACTION_THRESHOLD * r);
  if (logs) {
    logs.push(t('battle.tl.forward', {
      name: unit.name,
      pct: Math.round(r * 100),
      b: Math.round(before),
      a: Math.round(unit.actionGauge),
    }));
  }
}

/** 行动延后（推条）：减少行动值进度 */
export function applyActionDelay(unit, ratio, logs = null) {
  const r = Math.max(0, Math.min(0.95, ratio));
  const before = unit.actionGauge ?? 0;
  unit.actionGauge = Math.max(0, before - ACTION_THRESHOLD * r);
  if (logs) {
    logs.push(t('battle.tl.delay', {
      name: unit.name,
      pct: Math.round(r * 100),
      b: Math.round(before),
      a: Math.round(unit.actionGauge),
    }));
  }
}
