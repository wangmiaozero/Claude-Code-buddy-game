/**
 * 存档数据规范化 - 仅接受 SAVE_VERSION 匹配的存档（v1.0.47 起不迁移旧档）
 */

import { v4 as uuidv4 } from 'uuid';
import { INITIAL_RESOURCES, MOOD } from '../config/game.config.js';
import { todayStr, now } from '../utils/time.js';
import {
  SAVE_VERSION,
  createBossRecord,
  createDailyData,
  createEmptyEquipmentSlots,
  createEndgameState,
  createWarpState,
} from './SaveData.js';
import { mergeWarpState } from '../services/warpService.js';
import { calcPetLevelFromExp } from '../config/starRailLeveling.js';
import { syncPlayerLevelFromTotalExpField } from '../services/PlayerProgressionService.js';
import { migrateSave } from '../utils/Migrator.js';
import {
  isPlainObject,
  normalizeNumber,
  normalizeFortune,
  normalizeChallengeRecords,
  normalizeMailbox,
  normalizeMonsterDex,
  normalizeCollectionViewState,
  normalizeTeam,
} from './normalizeHelpers.js';
import { migrateElement } from '../core/elementRegistry.js';
import { PET_TEMPLATES } from '../config/pets.config.js';
import { getPathForSpecies, PATH_META } from '../config/paths.config.js';

function normalizeEndgameState(eg) {
  const d = createEndgameState();
  if (!isPlainObject(eg)) return d;
  return {
    periodKey: typeof eg.periodKey === 'string' ? eg.periodKey : d.periodKey,
    chaos: { ...d.chaos, ...(isPlainObject(eg.chaos) ? eg.chaos : {}) },
    fiction: { ...d.fiction, ...(isPlainObject(eg.fiction) ? eg.fiction : {}) },
    apocalypse: { ...d.apocalypse, ...(isPlainObject(eg.apocalypse) ? eg.apocalypse : {}) },
  };
}

function normalizePlayer(player, fallbackName = '开拓者') {
  if (!isPlainObject(player)) return null;

  const normalized = {
    id: typeof player.id === 'string' && player.id ? player.id : uuidv4(),
    name: typeof player.name === 'string' && player.name.trim() ? player.name.trim() : fallbackName,
    resources: {
      ...INITIAL_RESOURCES,
      ...(isPlainObject(player.resources) ? player.resources : {}),
    },
    playerLevel: normalizeNumber(player.playerLevel, 1),
    playerTotalExp: normalizeNumber(player.playerTotalExp, 0),
    consecutiveLoginDays: normalizeNumber(player.consecutiveLoginDays, 1),
    lastLoginDate: typeof player.lastLoginDate === 'string' && player.lastLoginDate
      ? player.lastLoginDate
      : todayStr(),
    totalLoginDays: normalizeNumber(player.totalLoginDays, 1),
    createdAt: normalizeNumber(player.createdAt, now()),
  };

  if (normalized.totalLoginDays < normalized.consecutiveLoginDays) {
    normalized.totalLoginDays = normalized.consecutiveLoginDays;
  }

  const newFields = ['evolutionStones', 'skillBooks', 'mythicFragments', 'bossTokens', 'chests', 'potions', 'lightConeCores', 'breakthroughMats', 'awakeningCores', 'relicDust', 'divineSigils', 'starRailPass', 'starRailSpecialPass', 'travelerGuides', 'characterMaterials'];
  // 旧版每日首次互动奖励误把战报消息写入资源表。
  delete normalized.resources.message;
  for (const field of newFields) {
    if (normalized.resources[field] == null) {
      normalized.resources[field] = INITIAL_RESOURCES[field] ?? 0;
    }
  }

  normalized.playerExpCurveVersion = 1;

  return normalized;
}

function syncPetLevelFromExp(pet) {
  const synced = calcPetLevelFromExp(pet.totalExp || 0, pet.breakthroughStage ?? 0);
  return { ...pet, level: synced.level };
}

function normalizePet(pet) {
  if (!isPlainObject(pet)) return null;
  if (typeof pet.id !== 'string' || !pet.id) return null;
  if (typeof pet.name !== 'string' || !pet.name) return null;
  if (typeof pet.speciesId !== 'string' || !pet.speciesId) return null;
  if (typeof pet.rarity !== 'string' || !pet.rarity) return null;
  if (typeof pet.personality !== 'string' || !pet.personality) return null;
  if (typeof pet.element !== 'string' || !pet.element) return null;

  const equippedRelics = {
    ...createEmptyEquipmentSlots(),
    ...(isPlainObject(pet.equippedRelics) ? pet.equippedRelics : {}),
  };
  const equippedRelicRefs = {
    ...createEmptyEquipmentSlots(),
    ...(isPlainObject(pet.equippedRelicRefs) ? pet.equippedRelicRefs : {}),
  };

  const skillLevels = isPlainObject(pet.skillLevels)
    ? Object.fromEntries(
        Object.entries(pet.skillLevels)
          .filter(([, value]) => Number.isFinite(value))
          .map(([key, value]) => [key, Math.max(0, Math.min(5, Number(value)))])
      )
    : {};

  const raw = {
    ...pet,
    element: migrateElement(pet.element),
    totalExp: normalizeNumber(pet.totalExp, 0),
    level: normalizeNumber(pet.level, 1),
    intimacy: normalizeNumber(pet.intimacy, 0),
    loyalty: normalizeNumber(pet.loyalty, 100),
    mood: typeof pet.mood === 'string' && pet.mood ? pet.mood : MOOD.CALM,
    trainingCount: normalizeNumber(pet.trainingCount, 0),
    battleCount: normalizeNumber(pet.battleCount, 0),
    chatCount: normalizeNumber(pet.chatCount, 0),
    companionDays: normalizeNumber(pet.companionDays, 0),
    evolutionStage: normalizeNumber(pet.evolutionStage, 0),
    skills: Array.isArray(pet.skills) ? pet.skills : [],
    ultimateSkill: pet.ultimateSkill ?? null,
    skillLevels,
    specialization: typeof pet.specialization === 'string' && pet.specialization
      ? pet.specialization
      : 'balanced',
    talents: Array.isArray(pet.talents) ? pet.talents : [],
    equippedRelics,
    equippedRelicRefs,
    equippedLightCone: typeof pet.equippedLightCone === 'string' && pet.equippedLightCone ? pet.equippedLightCone : null,
    equippedLightConeRef: isPlainObject(pet.equippedLightConeRef) ? pet.equippedLightConeRef : null,
    breakthroughStage: normalizeNumber(pet.breakthroughStage, 0),
    awakeningPassive: typeof pet.awakeningPassive === 'string' ? pet.awakeningPassive : null,
    levelBossWins: normalizeNumber(pet.levelBossWins, 0),
    chainWins: normalizeNumber(pet.chainWins, 0),
    lastInteractAt: normalizeNumber(pet.lastInteractAt, now()),
    createdAt: normalizeNumber(pet.createdAt, now()),
    battlePath: typeof pet.battlePath === 'string' && PATH_META[pet.battlePath]
      ? pet.battlePath
      : getPathForSpecies(pet.speciesId),
    eidolon: normalizeNumber(pet.eidolon, 0),
    characterTemplateId: typeof pet.characterTemplateId === 'string' && pet.characterTemplateId
      ? pet.characterTemplateId
      : (PET_TEMPLATES[pet.speciesId]?.characterTemplateId ?? null),
    traceMajorUnlocks: isPlainObject(pet.traceMajorUnlocks) ? pet.traceMajorUnlocks : {},
    extraTalentUnlocks: isPlainObject(pet.extraTalentUnlocks) ? pet.extraTalentUnlocks : {},
  };

  return syncPetLevelFromExp(raw);
}

function normalizeDaily(daily) {
  const base = createDailyData(
    typeof daily?.date === 'string' && daily.date ? daily.date : todayStr()
  );

  if (!isPlainObject(daily)) {
    return base;
  }

  return {
    ...base,
    ...daily,
    battleCount: normalizeNumber(daily.battleCount, base.battleCount),
    battleTarget: normalizeNumber(daily.battleTarget, base.battleTarget),
    checkedIn: Boolean(daily.checkedIn),
    firstChat: Boolean(daily.firstChat),
    firstFeed: Boolean(daily.firstFeed),
    firstTrain: Boolean(daily.firstTrain),
    battleRewardClaimed: Boolean(daily.battleRewardClaimed),
  };
}

function normalizeSettings(settings) {
  return {
    debug: Boolean(settings?.debug),
    language: typeof settings?.language === 'string' && ['zh', 'en'].includes(settings.language)
      ? settings.language
      : 'zh',
    todayEatChoices: Array.isArray(settings?.todayEatChoices)
      ? settings.todayEatChoices
          .map(item => String(item ?? '').trim().slice(0, 24))
          .filter(Boolean)
      : ['肯德基', '大食堂', '泡面'],
  };
}

function extractRawPets(data) {
  if (Array.isArray(data.pets) && data.pets.length > 0) {
    return data.pets;
  }
  return [];
}

export function normalizeSaveData(data) {
  if (!isPlainObject(data)) return null;
  if (data.saveVersion !== SAVE_VERSION) return null;

  const legacyPlayerName = typeof data.playerName === 'string' && data.playerName.trim()
    ? data.playerName.trim()
    : typeof data.name === 'string' && data.name.trim()
      ? data.name.trim()
      : '开拓者';
  let player = normalizePlayer(data.player, legacyPlayerName);
  if (!player) return null;
  player = syncPlayerLevelFromTotalExpField(player);

  const pets = extractRawPets(data).map(normalizePet);
  if (pets.length === 0 || pets.some(pet => !pet)) {
    return null;
  }

  const activePetId = pets.some(pet => pet.id === data.activePetId)
    ? data.activePetId
    : pets[0].id;

  const lastExitTime = normalizeNumber(data.lastExitTime, now());

  const base = {
    ...data,
    saveVersion: SAVE_VERSION,
    player,
    playerName: player.name,
    pets,
    activePetId,
    daily: normalizeDaily(data.daily),
    bossRecord: isPlainObject(data.bossRecord) ? {
      dailyBoss: isPlainObject(data.bossRecord.dailyBoss)
        ? { ...createBossRecord().dailyBoss, ...data.bossRecord.dailyBoss }
        : createBossRecord().dailyBoss,
      weeklyBoss: isPlainObject(data.bossRecord.weeklyBoss)
        ? { ...createBossRecord().weeklyBoss, ...data.bossRecord.weeklyBoss }
        : createBossRecord().weeklyBoss,
      levelBossClears: isPlainObject(data.bossRecord.levelBossClears) ? data.bossRecord.levelBossClears : {},
    } : createBossRecord(),
    settings: normalizeSettings(data.settings),
    lastExitTime,
    lastStaminaRegenTime: normalizeNumber(data.lastStaminaRegenTime, lastExitTime),
    offlineRewardPending: Boolean(data.offlineRewardPending),
    offlineRewardMillis: Math.max(0, normalizeNumber(data.offlineRewardMillis, 0)),
    stocks: Array.isArray(data.stocks) ? data.stocks : [],
    redeemedCodes: isPlainObject(data.redeemedCodes) ? data.redeemedCodes : {},
    shopStatus: isPlainObject(data.shopStatus) ? data.shopStatus : {},
    fortuneStatus: normalizeFortune(data.fortuneStatus),
    challengeRecords: normalizeChallengeRecords(data.challengeRecords),
    mailbox: normalizeMailbox(data.mailbox),
    collectionRewards: isPlainObject(data.collectionRewards) ? data.collectionRewards : {},
    achievements: isPlainObject(data.achievements) ? data.achievements : {},
    monsterDex: normalizeMonsterDex(data.monsterDex),
    collectionViewState: normalizeCollectionViewState(data.collectionViewState),
    team: normalizeTeam(data.team, pets, activePetId),
    teamPresets: Array.isArray(data.teamPresets)
      ? data.teamPresets.slice(0, 5).filter(p => p && typeof p === 'object').map(p => ({
        id: typeof p.id === 'string' && p.id ? p.id : uuidv4(),
        name: typeof p.name === 'string' && p.name.trim() ? p.name.trim().slice(0, 16) : '方案',
        slots: Array.isArray(p.slots) ? p.slots.slice(0, 4) : [null, null, null, null],
      }))
      : [],
    equipmentLoadouts: Array.isArray(data.equipmentLoadouts) ? data.equipmentLoadouts : [],
    onboardingCompleted: Boolean(data.onboardingCompleted ?? true),
    lastCatchupDate: typeof data.lastCatchupDate === 'string' ? data.lastCatchupDate : null,
    endgameState: normalizeEndgameState(data.endgameState),
    simUniverseState: isPlainObject(data.simUniverseState) ? data.simUniverseState : null,
    warpState: mergeWarpState(isPlainObject(data.warpState) ? data.warpState : createWarpState()),
    warpHistory: Array.isArray(data.warpHistory) ? data.warpHistory : [],
  };

  return migrateSave(base);
}
