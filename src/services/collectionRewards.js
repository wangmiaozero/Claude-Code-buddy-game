/**
 * 收藏奖励 / 成就：查询 / 领取 / 状态
 */

import { COLLECTION_REWARDS, SERIES_ACHIEVEMENTS } from './collectionData.js';
import { calcCollectionProgress } from './collectionProgress.js';

export function getRewardCurrentCount(reward, progress) {
  switch (reward.type) {
    case 'total': return progress.total;
    case 'zodiac': return progress.zodiac;
    case 'cute': return progress.cute;
    case 'divine': return progress.divine;
    case 'monster_total': return progress.monsterSeen;
    case 'monster_normal': return progress.monsterNormal;
    case 'monster_elite': return progress.monsterElite;
    case 'monster_boss': return progress.monsterBoss;
    case 'combined_total': return progress.combinedTotal;
    default: return 0;
  }
}

export function getRewardMaxCount(reward, progress) {
  switch (reward.type) {
    case 'total': return progress.totalMax;
    case 'zodiac': return progress.zodiacMax;
    case 'cute': return progress.cuteMax;
    case 'divine': return progress.divineMax;
    case 'monster_total': return progress.monsterMax;
    case 'monster_normal': return progress.monsterNormalMax;
    case 'monster_elite': return progress.monsterEliteMax;
    case 'monster_boss': return progress.monsterBossMax;
    case 'combined_total': return progress.combinedMax;
    default: return 0;
  }
}

export function getClaimableRewards(pets, collectionRewards, monsterDex = {}) {
  const prog = calcCollectionProgress(pets, monsterDex);
  return COLLECTION_REWARDS.filter(r => {
    if (collectionRewards[r.id]) return false;
    return getRewardCurrentCount(r, prog) >= r.threshold;
  });
}

export function claimCollectionReward(rewardId, pets, collectionRewards, resources, monsterDex = {}) {
  const reward = COLLECTION_REWARDS.find(r => r.id === rewardId);
  if (!reward) return { success: false, message: '奖励不存在' };
  if (collectionRewards[rewardId]) return { success: false, message: '该奖励已领取' };

  const prog = calcCollectionProgress(pets, monsterDex);
  const count = getRewardCurrentCount(reward, prog);
  if (count < reward.threshold) return { success: false, message: '收藏数量不足' };

  const newResources = { ...resources };
  for (const [k, v] of Object.entries(reward.rewards)) { newResources[k] = (newResources[k] || 0) + v; }

  return {
    success: true,
    message: `领取「${reward.desc}」奖励！`,
    rewards: reward.rewards,
    newResources,
    newCollectionRewards: { ...collectionRewards, [rewardId]: true },
  };
}

export function checkAndUnlockAchievements(pets, achievements) {
  const prog = calcCollectionProgress(pets);
  const newlyUnlocked = [];
  const updated = { ...achievements };

  for (const ach of SERIES_ACHIEVEMENTS) {
    if (updated[ach.id]?.unlockedAt) continue;
    const count = ach.series === 'zodiac' ? prog.zodiac : ach.series === 'cute' ? prog.cute : prog.divine;
    if (count >= ach.condition) {
      updated[ach.id] = { unlockedAt: Date.now(), claimed: false };
      newlyUnlocked.push(ach);
    }
  }
  return { updated, newlyUnlocked };
}

export function claimAchievementReward(achId, achievements, resources) {
  const ach = SERIES_ACHIEVEMENTS.find(a => a.id === achId);
  if (!ach) return { success: false, message: '成就不存在' };
  if (!achievements[achId]?.unlockedAt) return { success: false, message: '成就尚未达成' };
  if (achievements[achId]?.claimed) return { success: false, message: '奖励已领取' };

  const newResources = { ...resources };
  for (const [k, v] of Object.entries(ach.reward)) { newResources[k] = (newResources[k] || 0) + v; }

  return {
    success: true,
    message: `领取成就「${ach.name}」奖励！`,
    rewards: ach.reward,
    newResources,
    newAchievements: { ...achievements, [achId]: { ...achievements[achId], claimed: true } },
  };
}

export function getAchievementStatus(pets, achievements) {
  const prog = calcCollectionProgress(pets);
  return SERIES_ACHIEVEMENTS.map(ach => {
    const count = ach.series === 'zodiac' ? prog.zodiac : ach.series === 'cute' ? prog.cute : prog.divine;
    const max = ach.series === 'zodiac' ? prog.zodiacMax : ach.series === 'cute' ? prog.cuteMax : prog.divineMax;
    const state = achievements[ach.id];
    return { ...ach, current: count, max, unlocked: Boolean(state?.unlockedAt), claimed: Boolean(state?.claimed) };
  });
}
