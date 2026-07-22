/**
 * 存档后处理：仅补齐装备引用与 inventory 结构（v1.0.47 起不再做历史版本迁移）
 */

import { RELIC_SLOTS } from '../logic/Equipment.js';
import { getRelicMaxLevel, PET_LC_MAX_LEVEL } from '../config/starRailLeveling.js';
import {
  SAVE_VERSION,
  createChallengeRecords,
  createCollectionViewState,
  createEmptyEquipmentSlots,
  createEmptyInventory,
  createEndgameState,
} from '../models/SaveData.js';
import { buildLightConeRef, buildRelicRef } from '../logic/EquipManager.js';

function isPlainObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value);
}

function isRelicLike(item) {
  return isPlainObject(item) && typeof item.id === 'string' && RELIC_SLOTS.includes(item.slot);
}

function isLightConeLike(item) {
  return isPlainObject(item) && typeof item.id === 'string' && typeof item.templateId === 'string';
}

function dedupeById(items) {
  const seen = new Set();
  return items.filter(item => {
    if (!item?.id || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

function uniqueMatch(items, predicate) {
  const matches = items.filter(predicate);
  return matches.length === 1 ? matches[0] : null;
}

function findRelicByRef(relics, ref, slotHint = null) {
  if (!isPlainObject(ref) || !Array.isArray(relics) || relics.length === 0) return null;
  if (typeof ref.id === 'string' && ref.id) {
    const byId = relics.find(item => item.id === ref.id);
    if (byId) return byId;
  }
  if (Number.isFinite(ref.createdAt)) {
    const byCreatedAt = uniqueMatch(relics, item =>
      item.createdAt === ref.createdAt &&
      (!slotHint || item.slot === slotHint)
    );
    if (byCreatedAt) return byCreatedAt;
  }
  return uniqueMatch(relics, item =>
    (!slotHint || item.slot === slotHint) &&
    (!ref.slot || item.slot === ref.slot) &&
    (!ref.setId || item.setId === ref.setId) &&
    (!Number.isFinite(ref.stars) || item.stars === ref.stars) &&
    (!Number.isFinite(ref.level) || item.level === ref.level) &&
    (!ref.mainStatKey || item.mainStat?.key === ref.mainStatKey)
  );
}

function findLightConeByRef(lightCones, ref) {
  if (!isPlainObject(ref) || !Array.isArray(lightCones) || lightCones.length === 0) return null;
  if (typeof ref.id === 'string' && ref.id) {
    const byId = lightCones.find(item => item.id === ref.id);
    if (byId) return byId;
  }
  if (Number.isFinite(ref.createdAt)) {
    const byCreatedAt = uniqueMatch(lightCones, item => item.createdAt === ref.createdAt);
    if (byCreatedAt) return byCreatedAt;
  }
  return uniqueMatch(lightCones, item =>
    (!ref.templateId || item.templateId === ref.templateId) &&
    (!Number.isFinite(ref.stars) || item.stars === ref.stars) &&
    (!Number.isFinite(ref.superimposition) || item.superimposition === ref.superimposition)
  );
}

function migratePet(pet, inventory) {
  const equippedRelics = {
    ...createEmptyEquipmentSlots(),
    ...(isPlainObject(pet.equippedRelics) ? pet.equippedRelics : {}),
  };
  const equippedRelicRefs = {
    ...createEmptyEquipmentSlots(),
    ...(isPlainObject(pet.equippedRelicRefs) ? pet.equippedRelicRefs : {}),
  };

  for (const slot of RELIC_SLOTS) {
    const relicId = equippedRelics[slot];
    let relic = relicId ? inventory.relics.find(item => item.id === relicId) : null;
    if (!relic) relic = findRelicByRef(inventory.relics, equippedRelicRefs[slot], slot);
    equippedRelics[slot] = relic?.id ?? null;
    equippedRelicRefs[slot] = buildRelicRef(relic);
  }

  const rawLightConeId = pet.equippedLightCone ?? null;
  let lightCone = rawLightConeId ? inventory.lightCones.find(lc => lc.id === rawLightConeId) : null;
  if (!lightCone) lightCone = findLightConeByRef(inventory.lightCones, pet.equippedLightConeRef);

  return {
    ...pet,
    equippedRelics,
    equippedRelicRefs,
    equippedLightCone: lightCone?.id ?? null,
    equippedLightConeRef: buildLightConeRef(lightCone),
  };
}

function clampRelicLevels(relics) {
  return relics.map(r => {
    const max = getRelicMaxLevel(r.stars ?? 5);
    const level = Math.min(max, Math.max(0, Number(r.level) || 0));
    return { ...r, level };
  });
}

function clampLightConeLevels(lightCones) {
  return lightCones.map(lc => {
    const raw = lc.level ?? lc.enhanceLevel ?? 1;
    const level = Math.min(PET_LC_MAX_LEVEL, Math.max(1, Number(raw) || 1));
    const { enhanceLevel, ...rest } = lc;
    return { ...rest, level };
  });
}

function migrateInventory(data) {
  const existing = isPlainObject(data.inventory) ? data.inventory : {};
  const relics = clampRelicLevels(dedupeById([
    ...(Array.isArray(existing.relics) ? existing.relics.filter(isRelicLike) : []),
  ]));
  const lightCones = clampLightConeLevels(dedupeById([
    ...(Array.isArray(existing.lightCones) ? existing.lightCones.filter(isLightConeLike) : []),
  ]));
  return { ...createEmptyInventory(), relics, lightCones };
}

export function migrateSave(saveData) {
  if (!saveData) return saveData;
  const inventory = migrateInventory(saveData);
  const pets = (saveData.pets || []).map(pet => migratePet(pet, inventory));
  const activePetId = pets.some(pet => pet.id === saveData.activePetId)
    ? saveData.activePetId
    : pets[0]?.id ?? null;

  return {
    ...saveData,
    saveVersion: SAVE_VERSION,
    pets,
    activePetId,
    inventory,
    shopStatus: saveData.shopStatus || {},
    fortuneStatus: saveData.fortuneStatus ?? null,
    challengeRecords: saveData.challengeRecords || createChallengeRecords(),
    monsterDex: saveData.monsterDex || {},
    collectionViewState: saveData.collectionViewState || createCollectionViewState(),
    endgameState: saveData.endgameState || createEndgameState(),
  };
}
