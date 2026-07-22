/**
 * 周期挑战：周期管理 / 记录更新 / 排行汇总
 */

import { formatDurationLocalized, getNextWeeklyReset, getWeeklyResetStart, now } from '../utils/time.js';
import { t } from '../i18n/index.js';
import { createChallengeRecords } from '../models/SaveData.js';
import { EVENT_DUNGEON_POOL } from './challengeData.js';

const WEEKLY_RESET_WEEKDAY = 1;
const WEEKLY_RESET_HOUR = 4;

function getWeeklyPeriodKey(ts = now()) {
  return String(getWeeklyResetStart(ts, WEEKLY_RESET_WEEKDAY, WEEKLY_RESET_HOUR));
}

function hashSeed(seed) {
  let hash = 0;
  for (const ch of String(seed)) { hash = ((hash * 33) + ch.charCodeAt(0)) >>> 0; }
  return hash >>> 0;
}

function pickActiveEvent(periodKey) {
  return EVENT_DUNGEON_POOL[hashSeed(`event:${periodKey}`) % EVENT_DUNGEON_POOL.length];
}

export function ensureChallengeRecords(records, ts = now()) {
  const base = createChallengeRecords(ts);
  const merged = {
    ...base,
    ...(records || {}),
    weekly: {
      ...base.weekly, ...(records?.weekly || {}),
      dungeonBestTiers: { ...base.weekly.dungeonBestTiers, ...(records?.weekly?.dungeonBestTiers || {}) },
    },
    allTime: {
      ...base.allTime, ...(records?.allTime || {}),
      dungeonBestTiers: { ...base.allTime.dungeonBestTiers, ...(records?.allTime?.dungeonBestTiers || {}) },
    },
    tower: { ...base.tower, ...(records?.tower || {}), clearedFloors: records?.tower?.clearedFloors || base.tower.clearedFloors || [] },
    event: { ...base.event, ...(records?.event || {}) },
  };

  const weeklyPeriodKey = getWeeklyPeriodKey(ts);
  if (merged.weeklyPeriodKey !== weeklyPeriodKey) {
    merged.weeklyPeriodKey = weeklyPeriodKey;
    merged.weekly = { ...base.weekly };
  }
  if (merged.event.periodKey !== weeklyPeriodKey) {
    merged.event = { ...base.event, periodKey: weeklyPeriodKey, currentEventId: pickActiveEvent(weeklyPeriodKey).id };
  }
  if (!merged.event.currentEventId) {
    merged.event.currentEventId = pickActiveEvent(weeklyPeriodKey).id;
  }
  return merged;
}

export function getActiveEventInfo(records, ts = now()) {
  const normalized = ensureChallengeRecords(records, ts);
  const event = EVENT_DUNGEON_POOL.find(item => item.id === normalized.event.currentEventId)
    || pickActiveEvent(normalized.weeklyPeriodKey);
  const nextReset = getNextWeeklyReset(ts, WEEKLY_RESET_WEEKDAY, WEEKLY_RESET_HOUR);
  return {
    challengeRecords: normalized,
    event,
    remainingClears: Math.max(0, 3 - (normalized.event.clears || 0)),
    nextResetMs: Math.max(0, nextReset - ts),
    nextResetText: formatDurationLocalized(Math.max(0, nextReset - ts)),
  };
}

export function recordDungeonChallenge(records, dungeonId, tier, won, ts = now()) {
  const normalized = ensureChallengeRecords(records, ts);
  if (!won) return normalized;
  normalized.weekly.dungeonRuns += 1;
  normalized.allTime.dungeonRuns += 1;
  normalized.weekly.dungeonBestTiers[dungeonId] = Math.max(normalized.weekly.dungeonBestTiers[dungeonId] || 0, tier);
  normalized.allTime.dungeonBestTiers[dungeonId] = Math.max(normalized.allTime.dungeonBestTiers[dungeonId] || 0, tier);
  return normalized;
}

export function recordTowerWin(records, floor, ts = now()) {
  const normalized = ensureChallengeRecords(records, ts);
  normalized.weekly.towerClears += 1;
  normalized.allTime.towerClears += 1;
  normalized.weekly.towerHighestFloor = Math.max(normalized.weekly.towerHighestFloor || 0, floor);
  normalized.allTime.towerHighestFloor = Math.max(normalized.allTime.towerHighestFloor || 0, floor);
  normalized.tower.highestFloor = Math.max(normalized.tower.highestFloor || 0, floor);
  normalized.tower.lastAttemptFloor = floor + 1;
  if (!normalized.tower.clearedFloors) normalized.tower.clearedFloors = [];
  if (!normalized.tower.clearedFloors.includes(floor)) {
    normalized.tower.clearedFloors.push(floor);
  }
  return normalized;
}

export function recordEventWin(records, tier, ts = now()) {
  const normalized = ensureChallengeRecords(records, ts);
  normalized.event.clears += 1;
  normalized.event.bestTier = Math.max(normalized.event.bestTier || 0, tier);
  normalized.event.lastClearAt = ts;
  normalized.weekly.eventClears += 1;
  normalized.weekly.eventBestTier = Math.max(normalized.weekly.eventBestTier || 0, tier);
  normalized.allTime.eventClears += 1;
  normalized.allTime.eventBestTier = Math.max(normalized.allTime.eventBestTier || 0, tier);
  return normalized;
}

export function getRankingSummary(records, ts = now()) {
  const normalized = ensureChallengeRecords(records, ts);
  const nextReset = getNextWeeklyReset(ts, WEEKLY_RESET_WEEKDAY, WEEKLY_RESET_HOUR);
  const { weekly, allTime } = normalized;
  const dunTiers = Object.values(weekly.dungeonBestTiers || {});
  const topDungeonTier = dunTiers.length > 0 ? Math.max(...dunTiers) : 0;

  const wEvent = weekly.eventBestTier
    ? t('ranking.tier', { n: weekly.eventBestTier })
    : t('ranking.notCleared');
  const aEvent = allTime.eventBestTier
    ? t('ranking.tier', { n: allTime.eventBestTier })
    : t('ranking.noRecord');
  const wTop = topDungeonTier > 0
    ? t('ranking.tier', { n: topDungeonTier })
    : t('ranking.noRecord');

  return {
    challengeRecords: normalized,
    nextResetText: formatDurationLocalized(Math.max(0, nextReset - ts)),
    weeklyEntries: [
      { title: t('ranking.towerBestWeek'), value: t('ranking.floors', { n: weekly.towerHighestFloor || 0 }) },
      { title: t('ranking.eventBestWeek'), value: wEvent },
      { title: t('ranking.dungeonRunsWeek'), value: t('ranking.times', { n: weekly.dungeonRuns || 0 }) },
      { title: t('ranking.dungeonTopTierWeek'), value: wTop },
    ],
    allTimeEntries: [
      { title: t('ranking.towerBestAll'), value: t('ranking.floors', { n: allTime.towerHighestFloor || 0 }) },
      { title: t('ranking.eventBestAll'), value: aEvent },
      { title: t('ranking.dungeonRunsAll'), value: t('ranking.times', { n: allTime.dungeonRuns || 0 }) },
      { title: t('ranking.towerClearsAll'), value: t('ranking.times', { n: allTime.towerClears || 0 }) },
    ],
  };
}
