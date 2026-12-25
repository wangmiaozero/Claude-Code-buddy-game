/**
 * 存档数据结构定义与初始化
 */

import { v4 as uuidv4 } from 'uuid';
import { INITIAL_RESOURCES, MOOD } from '../config/game.config.js';
import { todayStr, now, getWeeklyResetStart } from '../utils/time.js';
import { TEAM_SIZE, DEFAULT_TEAM_NAME } from '../services/TeamService.js';

/** v1.0.47 起仅接受此版本；旧档不迁移 */
export const SAVE_VERSION = 14;

export function createEmptyEquipmentSlots() {
  return {
    head: null,
    hand: null,
    body: null,
    feet: null,
    orb: null,
    rope: null,
  };
}

export function createEmptyInventory() {
  return {
    relics: [],
    lightCones: [],
  };
}

/**
 * 创建新玩家数据
 */
export function createPlayer(name) {
  return {
    id: uuidv4(),
    name,
    resources: { ...INITIAL_RESOURCES },
    playerLevel: 1,
    playerTotalExp: 0,
    playerExpCurveVersion: 1,
    consecutiveLoginDays: 1,
    lastLoginDate: todayStr(),
    totalLoginDays: 1,
    createdAt: now(),
  };
}

/**
 * 创建新宠物数据
 * @param {object} template - 宠物模板
 * @param {string} petName - 用户给的名字
 * @param {string} rarity - 稀有度
 * @param {string} personality - 性格
 */
export function createPet(template, petName, rarity, personality) {
  return {
    id: uuidv4(),
    name: petName,
    speciesId: template.id,
    rarity,
    personality,
    element: template.element,
    totalExp: 0,
    level: 1,
    intimacy: 0,
    loyalty: 100,
    mood: MOOD.CALM,
    trainingCount: 0,
    battleCount: 0,
    chatCount: 0,
    companionDays: 0,
    evolutionStage: 0,
    skills: [...template.skills],
    ultimateSkill: template.ultimateSkill || null,
    skillLevels: {},
    eidolon: 0,
    characterTemplateId: template.characterTemplateId || null,
    traceMajorUnlocks: {},
    extraTalentUnlocks: {},
    specialization: 'balanced',
    talents: generateTalents(rarity),
    equippedRelics: createEmptyEquipmentSlots(),
    equippedRelicRefs: createEmptyEquipmentSlots(),
    equippedLightCone: null,
    equippedLightConeRef: null,
    breakthroughStage: 0,
    awakeningPassive: null,
    levelBossWins: 0,
    chainWins: 0,
    lastInteractAt: now(),
    createdAt: now(),
  };
}

/**
 * 根据稀有度生成天赋
 */
export function generateTalents(rarity) {
  const talentPool = {
    common: [
      { id: 'exp_bonus', name: '经验加成', description: '获得经验 +10%', value: 0.1 },
    ],
    rare: [
      { id: 'exp_bonus', name: '经验加成', description: '获得经验 +20%', value: 0.2 },
      { id: 'idle_bonus', name: '挂机收益', description: '挂机收益 +15%', value: 0.15 },
    ],
    sr: [
      { id: 'exp_bonus', name: '经验加成', description: '获得经验 +30%', value: 0.3 },
      { id: 'idle_bonus', name: '挂机收益', description: '挂机收益 +25%', value: 0.25 },
      { id: 'crit_bonus', name: '暴击天赋', description: '暴击率 +5%', value: 0.05 },
    ],
    epic: [
      { id: 'exp_bonus', name: '经验加成', description: '获得经验 +40%', value: 0.4 },
      { id: 'idle_bonus', name: '挂机收益', description: '挂机收益 +35%', value: 0.35 },
      { id: 'crit_bonus', name: '暴击天赋', description: '暴击率 +8%', value: 0.08 },
      { id: 'train_discount', name: '训练折扣', description: '训练消耗 -20%', value: 0.2 },
    ],
    legendary: [
      { id: 'exp_bonus', name: '经验加成', description: '获得经验 +60%', value: 0.6 },
      { id: 'idle_bonus', name: '挂机收益', description: '挂机收益 +50%', value: 0.5 },
      { id: 'crit_bonus', name: '暴击天赋', description: '暴击率 +12%', value: 0.12 },
      { id: 'train_discount', name: '训练折扣', description: '训练消耗 -30%', value: 0.3 },
      { id: 'battle_drop', name: '战斗掉落', description: '战斗胜利额外掉落', value: 1 },
    ],
    mythic: [
      { id: 'exp_bonus', name: '经验加成', description: '获得经验 +100%', value: 1.0 },
      { id: 'idle_bonus', name: '挂机收益', description: '挂机收益 +80%', value: 0.8 },
      { id: 'crit_bonus', name: '暴击天赋', description: '暴击率 +20%', value: 0.2 },
      { id: 'train_discount', name: '训练折扣', description: '训练消耗 -50%', value: 0.5 },
      { id: 'battle_drop', name: '战斗掉落', description: '战斗胜利额外掉落', value: 2 },
    ],
  };
  return talentPool[rarity] || talentPool.common;
}

/**
 * 创建 Boss 挑战记录
 */
export function createBossRecord() {
  return {
    dailyBoss: {
      lastChallengeTime: 0,
      currentBossId: null,
      periodStart: 0,
    },
    weeklyBoss: {
      lastChallengeTime: 0,
      currentBossId: null,
      periodStart: 0,
    },
    levelBossClears: {},
  };
}

/**
 * 创建每日任务数据
 */
export function createDailyData(date) {
  return {
    date,
    checkedIn: false,
    firstChat: false,
    firstFeed: false,
    firstTrain: false,
    battleCount: 0,
    battleTarget: 3,
    battleRewardClaimed: false,
  };
}

export function createChallengeRecords(ts = now()) {
  const weeklyPeriodKey = String(getWeeklyResetStart(ts, 1, 4));
  const dungeonBestTiers = {
    relic_realm: 0,
    lightcone_tower: 0,
    gold_ruins: 0,
    exp_ruins: 0,
    skill_ruins: 0,
    material_ruins: 0,
  };

  return {
    weeklyPeriodKey,
    weekly: {
      towerHighestFloor: 0,
      towerClears: 0,
      eventClears: 0,
      eventBestTier: 0,
      dungeonRuns: 0,
      dungeonBestTiers: { ...dungeonBestTiers },
    },
    allTime: {
      towerHighestFloor: 0,
      towerClears: 0,
      eventClears: 0,
      eventBestTier: 0,
      dungeonRuns: 0,
      dungeonBestTiers: { ...dungeonBestTiers },
    },
    tower: {
      highestFloor: 0,
      lastAttemptFloor: 1,
      clearedFloors: [],
    },
    event: {
      periodKey: weeklyPeriodKey,
      currentEventId: null,
      clears: 0,
      bestTier: 0,
      lastClearAt: 0,
    },
  };
}

export function createCollectionViewState() {
  return {
    lastSection: 'overview',
    petSeries: 'all',
    monsterTier: 'all',
  };
}

export function createEndgameState() {
  return {
    periodKey: '',
    chaos: { bestStars: 0, bestTurns: 9999, attempts: 0 },
    fiction: { bestScore: 0, attempts: 0 },
    apocalypse: { bestStars: 0, attempts: 0 },
  };
}

export function createWarpState() {
  return {
    beginner: { pity4: 0, pity5: 0, pullsUsed: 0, completed: false },
    standard: { pity4: 0, pity5: 0 },
    limitedChar: { pity4: 0, pity5: 0, guaranteeNext: false },
    limitedLc: { pity4: 0, pity5: 0, guaranteeNext: false },
  };
}

/**
 * 创建完整存档数据（多宠编队，slots 前 N 位填满）
 * @param {object[]} pets 至少 1 只，顺序即编队顺序
 */
export function createSaveDataFromPets(player, pets) {
  if (!pets?.length) throw new Error('createSaveDataFromPets: 至少需要一只宠物');
  const teamSlots = new Array(TEAM_SIZE).fill(null);
  for (let i = 0; i < Math.min(TEAM_SIZE, pets.length); i++) {
    teamSlots[i] = pets[i].id;
  }
  const activePetId = pets[0].id;
  return {
    saveVersion: SAVE_VERSION,
    player,
    pets: [...pets],
    activePetId,
    team: { slots: teamSlots, name: DEFAULT_TEAM_NAME },
    daily: createDailyData(todayStr()),
    bossRecord: createBossRecord(),
    inventory: createEmptyInventory(),
    shopStatus: {},
    settings: {
      debug: false,
      language: 'zh',
    },
    lastExitTime: now(),
    offlineRewardPending: false,
    offlineRewardMillis: 0,
    fortuneStatus: null,
    challengeRecords: createChallengeRecords(),
    mailbox: {
      claimed: {},
    },
    collectionRewards: {},   // 收藏奖励领取记录 { rewardId: true }
    achievements: {},        // 成就达成记录 { achievementId: { unlockedAt, claimed } }
    monsterDex: {},          // 怪物图鉴记录 { monsterId: { seenAt, defeatedCount, ... } }
    collectionViewState: createCollectionViewState(),
    equipmentLoadouts: [],   // 装备方案 [{ id, name, petId, relics:{slot:id}, lightConeId, savedAt }]
    onboardingCompleted: false,
    lastCatchupDate: null,
    teamPresets: [],
    endgameState: createEndgameState(),
    simUniverseState: null,
    warpState: createWarpState(),
    warpHistory: [],
  };
}

// 拆分到 SaveDataHelpers.js，此处 re-export 保持兼容
export { createSaveData, getActivePet, updatePetInSave } from './SaveDataHelpers.js';

export { normalizeSaveData } from './SaveDataNormalizer.js';
