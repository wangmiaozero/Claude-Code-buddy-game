/**
 * 装备方案服务 — 保存/读取/应用
 */

import { v4 as uuidv4 } from 'uuid';
import { RELIC_SLOTS } from '../logic/Equipment.js';
import { equipRelic } from '../logic/EquipManager.js';
import { t } from '../i18n/index.js';

/**
 * 保存当前宠物的装备方案
 */
export function saveLoadout(pet, inventory, loadouts, name) {
  const relics = {};
  for (const slot of RELIC_SLOTS) {
    relics[slot] = pet.equippedRelics?.[slot] || null;
  }

  const loadout = {
    id: uuidv4(),
    name: name || t('svc.loadout.defaultName', { n: loadouts.length + 1 }),
    petId: pet.id,
    petName: pet.name,
    relics,
    lightConeId: pet.equippedLightCone || null,
    savedAt: Date.now(),
  };

  return {
    success: true,
    message: t('svc.loadout.saved', { name: loadout.name }),
    loadout,
    newLoadouts: [...loadouts, loadout],
  };
}

/**
 * 应用装备方案到宠物
 * 返回应用结果，包含跳过原因
 */
export function applyLoadout(loadoutId, pet, inventory, allPets, loadouts) {
  const loadout = loadouts.find(l => l.id === loadoutId);
  if (!loadout) return { success: false, message: t('svc.loadout.missing') };

  const otherPetsEquipped = new Set(
    allPets
      .filter(p => p.id !== pet.id)
      .flatMap(p => Object.values(p.equippedRelics || {}).filter(Boolean))
  );

  // 其他宠物装备的光锥 id
  const otherPetsLightCones = new Set(
    allPets
      .filter(p => p.id !== pet.id)
      .map(p => p.equippedLightCone)
      .filter(Boolean)
  );

  let updatedPet = { ...pet };
  const applied = [];
  const skipped = [];

  // 应用遗器
  for (const slot of RELIC_SLOTS) {
    const relicId = loadout.relics[slot];
    if (!relicId) {
      const curId = updatedPet.equippedRelics?.[slot];
      if (curId) {
        const curRelic = inventory.relics.find(r => r.id === curId);
        if (curRelic?.locked) {
          skipped.push({ slot, reason: t('svc.loadout.currentLocked') });
        } else {
          updatedPet = {
            ...updatedPet,
            equippedRelics: { ...updatedPet.equippedRelics, [slot]: null },
            equippedRelicRefs: { ...(updatedPet.equippedRelicRefs || {}), [slot]: null },
          };
          applied.push({ slot, action: t('svc.loadout.unequip') });
        }
      }
      continue;
    }

    const relic = inventory.relics.find(r => r.id === relicId);
    if (!relic) { skipped.push({ slot, reason: t('svc.loadout.relicGone') }); continue; }

    const curId = updatedPet.equippedRelics?.[slot];
    if (curId && curId !== relicId) {
      const curRelic = inventory.relics.find(r => r.id === curId);
      if (curRelic?.locked) { skipped.push({ slot, reason: t('svc.loadout.currentLocked') }); continue; }
    }

    if (otherPetsEquipped.has(relicId)) { skipped.push({ slot, reason: t('svc.loadout.relicOtherEquipped') }); continue; }

    const result = equipRelic(updatedPet, relicId, inventory);
    if (result.success) {
      updatedPet = result.updatedPet;
      applied.push({ slot, relicId });
    } else {
      skipped.push({ slot, reason: result.message });
    }
  }

  // 应用光锥（完整冲突处理）
  const targetLcId = loadout.lightConeId;
  if (targetLcId === null || targetLcId === undefined) {
    // 方案里光锥为空：卸下当前光锥（如果未锁定）
    const curLcId = updatedPet.equippedLightCone;
    if (curLcId) {
      const curLc = inventory.lightCones?.find(l => l.id === curLcId);
      if (curLc?.locked) {
        skipped.push({ slot: 'lightCone', reason: t('svc.loadout.lcLockedUnequip') });
      } else {
        updatedPet = { ...updatedPet, equippedLightCone: null, equippedLightConeRef: null };
        applied.push({ slot: 'lightCone', action: t('svc.loadout.unequip') });
      }
    }
  } else {
    // 方案里有光锥：检查各种冲突
    const lc = inventory.lightCones?.find(l => l.id === targetLcId);
    if (!lc) {
      skipped.push({ slot: 'lightCone', reason: t('svc.loadout.lcGone') });
    } else if (otherPetsLightCones.has(targetLcId)) {
      skipped.push({ slot: 'lightCone', reason: t('svc.loadout.lcOtherEquipped') });
    } else {
      // 当前已装备不同光锥且已锁定
      const curLcId = updatedPet.equippedLightCone;
      if (curLcId && curLcId !== targetLcId) {
        const curLc = inventory.lightCones?.find(l => l.id === curLcId);
        if (curLc?.locked) {
          skipped.push({ slot: 'lightCone', reason: t('svc.loadout.lcLocked') });
        } else {
          updatedPet = { ...updatedPet, equippedLightCone: lc.id, equippedLightConeRef: { id: lc.id, templateId: lc.templateId } };
          applied.push({ slot: 'lightCone', lcId: lc.id });
        }
      } else {
        updatedPet = { ...updatedPet, equippedLightCone: lc.id, equippedLightConeRef: { id: lc.id, templateId: lc.templateId } };
        applied.push({ slot: 'lightCone', lcId: lc.id });
      }
    }
  }

  return {
    success: true,
    message: t('svc.loadout.applied', { name: loadout.name, applied: applied.length, skipped: skipped.length }),
    updatedPet,
    applied,
    skipped,
  };
}

/**
 * 删除方案
 */
export function deleteLoadout(loadoutId, loadouts) {
  const loadout = loadouts.find(l => l.id === loadoutId);
  if (!loadout) return { success: false, message: t('svc.loadout.missing') };
  return {
    success: true,
    message: t('svc.loadout.deleted', { name: loadout.name }),
    newLoadouts: loadouts.filter(l => l.id !== loadoutId),
  };
}
