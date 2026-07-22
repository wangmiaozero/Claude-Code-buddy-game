/**
 * 存档规范化辅助函数（从 SaveDataNormalizer 拆出）
 */

import {
  createChallengeRecords,
  createCollectionViewState,
} from './SaveData.js';
import {
  createDefaultTeam,
  TEAM_SIZE,
  DEFAULT_TEAM_NAME,
  TEAM_NAME_MAX_LEN,
} from '../services/TeamService.js';

export function isPlainObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value);
}

export function normalizeNumber(value, fallback) {
  return Number.isFinite(value) ? value : fallback;
}

export function normalizeFortune(fortune) {
  if (!isPlainObject(fortune)) return null;
  if (typeof fortune.periodKey !== 'string' || !fortune.periodKey) return null;
  return {
    periodKey: fortune.periodKey,
    drawn: Boolean(fortune.drawn),
    result: isPlainObject(fortune.result) ? fortune.result : null,
  };
}

export function normalizeChallengeRecords(challengeRecords) {
  const base = createChallengeRecords();
  if (!isPlainObject(challengeRecords)) return base;

  return {
    ...base,
    ...challengeRecords,
    weeklyPeriodKey: typeof challengeRecords.weeklyPeriodKey === 'string' && challengeRecords.weeklyPeriodKey
      ? challengeRecords.weeklyPeriodKey
      : base.weeklyPeriodKey,
    weekly: {
      ...base.weekly,
      ...(isPlainObject(challengeRecords.weekly) ? challengeRecords.weekly : {}),
      dungeonBestTiers: {
        ...base.weekly.dungeonBestTiers,
        ...(isPlainObject(challengeRecords.weekly?.dungeonBestTiers) ? challengeRecords.weekly.dungeonBestTiers : {}),
      },
    },
    allTime: {
      ...base.allTime,
      ...(isPlainObject(challengeRecords.allTime) ? challengeRecords.allTime : {}),
      dungeonBestTiers: {
        ...base.allTime.dungeonBestTiers,
        ...(isPlainObject(challengeRecords.allTime?.dungeonBestTiers) ? challengeRecords.allTime.dungeonBestTiers : {}),
      },
    },
    tower: {
      ...base.tower,
      ...(isPlainObject(challengeRecords.tower) ? challengeRecords.tower : {}),
    },
    event: {
      ...base.event,
      ...(isPlainObject(challengeRecords.event) ? challengeRecords.event : {}),
    },
  };
}

export function normalizeMailbox(mailbox) {
  return {
    claimed: isPlainObject(mailbox?.claimed) ? mailbox.claimed : {},
  };
}

export function normalizeMonsterDex(monsterDex) {
  if (!isPlainObject(monsterDex)) return {};
  return Object.fromEntries(
    Object.entries(monsterDex)
      .filter(([key]) => typeof key === 'string' && key)
      .map(([key, value]) => [
        key,
        {
          id: key,
          name: typeof value?.name === 'string' ? value.name : key,
          element: typeof value?.element === 'string' ? value.element : 'neutral',
          seenAt: normalizeNumber(value?.seenAt, 0),
          lastSeenAt: normalizeNumber(value?.lastSeenAt, 0),
          seenCount: normalizeNumber(value?.seenCount, 0),
          defeatedCount: normalizeNumber(value?.defeatedCount, 0),
          lastDefeatedAt: normalizeNumber(value?.lastDefeatedAt, 0),
          bestLevel: normalizeNumber(value?.bestLevel, 0),
          source: typeof value?.source === 'string' ? value.source : '未知来源',
          tier: typeof value?.tier === 'string' ? value.tier : 'normal',
        },
      ])
  );
}

export function normalizeCollectionViewState(viewState) {
  return {
    ...createCollectionViewState(),
    ...(isPlainObject(viewState) ? viewState : {}),
  };
}

/**
 * 规范化编队数据，旧档自动生成默认编队
 */
export function normalizeTeam(team, pets, activePetId) {
  if (!isPlainObject(team) || !Array.isArray(team.slots)) {
    return createDefaultTeam(pets, activePetId);
  }

  // 确保 slots 长度为 TEAM_SIZE，过滤无效 id
  const petIds = new Set(pets.map(p => p.id));
  const slots = team.slots
    .slice(0, TEAM_SIZE)
    .map(id => (typeof id === 'string' && petIds.has(id)) ? id : null);
  while (slots.length < TEAM_SIZE) slots.push(null);

  // 确保 activePetId 在 slot 0
  if (slots[0] !== activePetId) {
    const idx = slots.indexOf(activePetId);
    if (idx > 0) {
      [slots[0], slots[idx]] = [slots[idx], slots[0]];
    } else {
      slots[0] = activePetId;
    }
  }

  const name = typeof team?.name === 'string' && team.name.trim()
    ? team.name.trim().slice(0, TEAM_NAME_MAX_LEN)
    : DEFAULT_TEAM_NAME;

  return { slots, name };
}
