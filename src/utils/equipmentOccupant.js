/**
 * 背包 / 列表统一：遗器、光锥当前装备归属（玩家可读角色名）
 */

/**
 * @returns {string|null} 装备该遗器的宠物/角色名；未装备则 null
 */
export function findRelicOccupantName(relicId, pets) {
  if (!relicId || !pets?.length) return null;
  const p = pets.find(pet => Object.values(pet.equippedRelics || {}).includes(relicId));
  return p?.name ?? null;
}

/**
 * @returns {string|null} 装备该光锥的宠物/角色名；未装备则 null
 */
export function findLightConeOccupantName(lightConeId, pets) {
  if (!lightConeId || !pets?.length) return null;
  const p = pets.find(pet => pet.equippedLightCone === lightConeId);
  return p?.name ?? null;
}

/** 列表行展示：`[景元已装备]` 或 `未装备` */
export function formatEquipmentOccupantLabel(wearerName) {
  if (!wearerName) return '未装备';
  return `[${wearerName}已装备]`;
}
