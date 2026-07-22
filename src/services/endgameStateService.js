/**
 * 终局周期与最佳记录合并
 */

import { getWeeklyResetStart } from '../utils/time.js';
import { createEndgameState } from '../models/SaveData.js';

export function currentEndgamePeriodKey() {
  return `w${getWeeklyResetStart()}`;
}

export function ensureEndgamePeriod(saveData) {
  const key = currentEndgamePeriodKey();
  let es = saveData.endgameState || createEndgameState();
  if (es.periodKey === key) return { ...saveData, endgameState: es };
  return {
    ...saveData,
    endgameState: { ...createEndgameState(), periodKey: key },
  };
}

export function mergeEndgameReport(saveData, report) {
  if (!report) return saveData;
  const s = ensureEndgamePeriod(saveData);
  const es = { ...s.endgameState };
  if (report.mode === 'chaos') {
    es.chaos = {
      ...es.chaos,
      attempts: (es.chaos.attempts || 0) + 1,
      bestStars: report.cleared ? Math.max(es.chaos.bestStars || 0, report.stars || 0) : es.chaos.bestStars,
      bestTurns: report.cleared && report.totalTurns != null
        ? Math.min(es.chaos.bestTurns ?? 9999, report.totalTurns)
        : es.chaos.bestTurns,
    };
  }
  if (report.mode === 'fiction') {
    es.fiction = {
      ...es.fiction,
      attempts: (es.fiction.attempts || 0) + 1,
      bestScore: Math.max(es.fiction.bestScore || 0, report.fictionDamage || 0),
    };
  }
  if (report.mode === 'apocalypse') {
    es.apocalypse = {
      ...es.apocalypse,
      attempts: (es.apocalypse.attempts || 0) + 1,
      bestStars: report.win ? Math.max(es.apocalypse.bestStars || 0, report.stars || 0) : es.apocalypse.bestStars,
    };
  }
  return { ...s, endgameState: es };
}
