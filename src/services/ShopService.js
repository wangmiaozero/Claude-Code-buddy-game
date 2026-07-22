/**
 * 商店服务 — 购买逻辑、货币校验、神秘商人每日刷新
 */

import { ResourceService } from './ResourceService.js';
import { createRelic } from '../logic/Equipment.js';
import { RELIC_SLOTS, RELIC_SETS } from '../logic/Equipment.js';
import { getDailyResetStart } from '../utils/time.js';
import {
  MYSTERY_POOL,
  MYSTERY_ITEM_COUNT_RANGE,
  MYSTERY_DISCOUNT_RANGE,
} from '../config/ShopConfig.js';
import { meetsShopItemLevel } from '../config/playerUnlocks.js';
import { t, isZh } from '../i18n/index.js';

// ── 神秘商人刷新 ──────────────────────────────────────────────────────────────

/**
 * 获取当前 4:00 周期的 periodKey（字符串，幂等）
 */
function getMysteryPeriodKey() {
  const resetTs = getDailyResetStart(Date.now(), 4);
  return String(resetTs);
}

/**
 * 获取今日神秘商人商品（懒加载，存入 shopStatus）
 * 刷新周期：每天凌晨 4:00
 */
export function getMysteryMerchant(shopStatus = {}, playerLevel = 1) {
  const periodKey = getMysteryPeriodKey();

  if (shopStatus.mysteryPeriod === periodKey && Array.isArray(shopStatus.mysteryItems)) {
    return { items: shopStatus.mysteryItems, shopStatus };
  }

  // 新周期，重新生成
  const [minCount, maxCount] = MYSTERY_ITEM_COUNT_RANGE;
  const count = minCount + Math.floor(Math.random() * (maxCount - minCount + 1));

  let pool = MYSTERY_POOL.filter(entry => meetsShopItemLevel(playerLevel, entry));
  if (pool.length === 0) {
    pool = MYSTERY_POOL.filter(e => !e.minPlayerLevel || e.minPlayerLevel <= 1);
  }
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const selected = shuffled.slice(0, count);

  const [minDisc, maxDisc] = MYSTERY_DISCOUNT_RANGE;
  const items = selected.map(item => {
    const ratio = minDisc + Math.random() * (maxDisc - minDisc);
    const discountedGold = Math.round(item.baseGold * ratio);
    return {
      ...item,
      cost: { gold: discountedGold },
      originalGold: item.baseGold,
      discountPct: Math.round((1 - ratio) * 100),
      purchased: false,
    };
  });

  const newShopStatus = {
    ...shopStatus,
    mysteryPeriod: periodKey,
    mysteryItems: items,
  };

  return { items, shopStatus: newShopStatus };
}

// ── 通用购买逻辑 ──────────────────────────────────────────────────────────────

/**
 * 购买普通商品（补给/光锥核心/Boss兑换）
 * @param {object} resources
 * @param {{ cost: object, reward: object }} item
 * @returns {{ success, message, newResources, relicDrop }}
 */
export function purchaseItem(resources, item, playerLevel = 1) {
  if (!meetsShopItemLevel(playerLevel, item)) {
    const need = item.minPlayerLevel || 1;
    return { success: false, message: t('shop.needTrailblazerLevel', { n: need }) };
  }
  if (!ResourceService.hasEnough(resources, item.cost)) {
    const shortage = buildShortageMsg(resources, item.cost);
    return { success: false, message: t('shop.notEnough', { detail: shortage }) };
  }

  let newResources = ResourceService.deduct(resources, item.cost);
  let relicDrop = null;

  if (item.reward.type === 'relic') {
    relicDrop = rollRelicDrop(item.reward.stars);
  } else {
    newResources = ResourceService.add(newResources, item.reward);
  }

  return { success: true, newResources, relicDrop, message: t('shop.purchaseOk') };
}

/**
 * 购买神秘商人商品（标记为已购买，防止重复）
 * @param {object} resources
 * @param {object} shopStatus
 * @param {string} itemId
 * @returns {{ success, message, newResources, relicDrop, shopStatus }}
 */
export function purchaseMysteryItem(resources, shopStatus, itemId, playerLevel = 1) {
  const { items, shopStatus: freshStatus } = getMysteryMerchant(shopStatus, playerLevel);
  const item = items.find(i => i.id === itemId);

  if (!item) return { success: false, message: t('shop.itemMissing') };
  if (item.purchased) return { success: false, message: t('shop.mysteryAlready') };

  const result = purchaseItem(resources, item, playerLevel);
  if (!result.success) return { ...result, shopStatus: freshStatus };

  const updatedItems = freshStatus.mysteryItems.map(i =>
    i.id === itemId ? { ...i, purchased: true } : i
  );

  return {
    ...result,
    shopStatus: { ...freshStatus, mysteryItems: updatedItems },
  };
}

// ── 工具函数 ──────────────────────────────────────────────────────────────────

function rollRelicDrop(stars) {
  const setIds = Object.keys(RELIC_SETS);
  const setId = setIds[Math.floor(Math.random() * setIds.length)];
  const slot = RELIC_SLOTS[Math.floor(Math.random() * RELIC_SLOTS.length)];
  return createRelic(slot, setId, stars);
}

function buildShortageMsg(resources, cost) {
  const parts = [];
  const sep = isZh() ? '，' : ', ';
  for (const [key, need] of Object.entries(cost)) {
    const have = resources[key] || 0;
    if (have < need) {
      const label = t(`res.${key}`) || key;
      parts.push(t('shop.shortagePart', { label, need, have }));
    }
  }
  return parts.join(sep);
}
