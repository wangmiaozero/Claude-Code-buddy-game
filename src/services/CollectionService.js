/**
 * 收藏系统入口 — re-export 子模块 + Dashboard 汇总
 * 子模块：collectionData / collectionProgress / collectionRewards
 */

export {
  RESOURCE_LABELS, MONSTER_CODEX, MONSTER_CODEX_MAP,
  COLLECTION_REWARDS, SERIES_ACHIEVEMENTS,
  getPetTitles, getPetPrimaryTitle, getCollectionSeriesName,
} from './collectionData.js';

export {
  calcCollectionProgress, recordMonsterEncounter,
  buildMonsterDexStatus, getSeriesProgressRows,
} from './collectionProgress.js';

export {
  getRewardCurrentCount, getRewardMaxCount,
  getClaimableRewards, claimCollectionReward,
  checkAndUnlockAchievements, claimAchievementReward, getAchievementStatus,
} from './collectionRewards.js';

import { calcCollectionProgress, buildMonsterDexStatus } from './collectionProgress.js';
import { getClaimableRewards, getAchievementStatus, getRewardCurrentCount, getRewardMaxCount } from './collectionRewards.js';
import { COLLECTION_REWARDS } from './collectionData.js';
import { buildMissingPetSuggestions, buildMissingMonsterSuggestions } from './collectionProgress.js';

export function buildCollectionDashboard(saveData) {
  const progress = calcCollectionProgress(saveData.pets || [], saveData.monsterDex || {});
  const claimableRewards = getClaimableRewards(saveData.pets || [], saveData.collectionRewards || {}, saveData.monsterDex || {});
  const achievements = getAchievementStatus(saveData.pets || [], saveData.achievements || {});
  const claimableAchievements = achievements.filter(item => item.unlocked && !item.claimed);
  const nextRewards = COLLECTION_REWARDS
    .filter(item => !saveData.collectionRewards?.[item.id])
    .map(item => ({
      ...item,
      current: getRewardCurrentCount(item, progress),
      max: getRewardMaxCount(item, progress),
      gap: Math.max(0, item.threshold - getRewardCurrentCount(item, progress)),
    }))
    .sort((a, b) => a.gap - b.gap || a.threshold - b.threshold)
    .slice(0, 4);

  return {
    progress,
    claimableRewards,
    achievements,
    claimableAchievements,
    nextRewards,
    missingPets: buildMissingPetSuggestions(saveData.pets || []),
    missingMonsters: buildMissingMonsterSuggestions(saveData.monsterDex || {}),
    monsterDexEntries: buildMonsterDexStatus(saveData.monsterDex || {}),
  };
}
