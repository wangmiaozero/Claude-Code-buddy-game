/**
 * 玩家等级解锁：副本层级、功能入口（与宠物等级无关）
 */

/** 解锁副本 T 层所需的玩家等级（线性分段） */
export function getMaxDungeonTierForPlayerLevel(playerLevel) {
  const lv = Math.max(1, playerLevel || 1);
  if (lv >= 120) return 10;
  if (lv >= 90) return 9;
  if (lv >= 70) return 8;
  if (lv >= 55) return 7;
  if (lv >= 42) return 6;
  if (lv >= 30) return 5;
  if (lv >= 22) return 4;
  if (lv >= 15) return 3;
  if (lv >= 8) return 2;
  return 1;
}

/** 神秘商人高阶条目需要玩家等级 */
export function canSeeMysteryTier(playerLevel, tier) {
  return (playerLevel || 1) >= (tier === 'high' ? 25 : 0);
}

/** 商店商品是否满足开拓者等级（无 minPlayerLevel 视为无限制） */
export function meetsShopItemLevel(playerLevel, item) {
  const need = item?.minPlayerLevel;
  if (need == null || need <= 1) return true;
  return Math.max(1, playerLevel || 1) >= need;
}
