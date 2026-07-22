/**
 * 跃迁单次结果：UP/歪、保底变化摘要（展示层）
 */

import { LIMITED_CHAR_BANNERS, LIMITED_LC_BANNERS, POOL_TYPES } from '../config/warp/warpCatalog.js';

function findCharBanner(id) {
  return LIMITED_CHAR_BANNERS.find(b => b.id === id);
}

function findLcBanner(id) {
  return LIMITED_LC_BANNERS.find(b => b.id === id);
}

/**
 * @param {object} ctx
 * @param {string} ctx.poolType
 * @param {string} [ctx.bannerCharId]
 * @param {string} [ctx.bannerLcId]
 * @param {object} ctx.sliceBefore - 本次抽前 poolSlice 快照 { pity5, pity4, guaranteeNext? }
 * @param {object} sim - simulatePull 返回值
 * @param {object} record - applyReward 的 record + tier
 */
export function enrichWarpPullRow(ctx, sim, record) {
  const { poolType, bannerCharId, bannerLcId, sliceBefore } = ctx;
  const tier = sim.tier;
  const kind = record.kind;

  let itemType = '光锥';
  if (kind === 'pet' || kind === 'pet_dup') itemType = '角色';

  let isUp = null;
  let isOffBanner = false;

  if (poolType === POOL_TYPES.limitedChar && tier === 5 && (kind === 'pet' || kind === 'pet_dup')) {
    const b = findCharBanner(bannerCharId);
    if (b && record.speciesId) {
      isUp = record.speciesId === b.speciesId;
      isOffBanner = !isUp;
    }
  } else if (poolType === POOL_TYPES.limitedLc && tier === 5 && (kind === 'lc' || kind === 'lc_dup' || kind === 'lc_full')) {
    const b = findLcBanner(bannerLcId);
    if (b && record.templateId) {
      if (kind === 'lc_full') {
        isUp = record.templateId === b.templateId;
        isOffBanner = false;
      } else {
        isUp = record.templateId === b.templateId;
        isOffBanner = !isUp;
      }
    }
  }

  const guaranteeFlipped =
    poolType === POOL_TYPES.limitedChar || poolType === POOL_TYPES.limitedLc
      ? Boolean(sliceBefore?.guaranteeNext) !== Boolean(sim.guaranteeNext)
      : false;

  return {
    ...record,
    itemType,
    isUp,
    isOffBanner,
    pity5Before: sliceBefore?.pity5 ?? null,
    pity4Before: sliceBefore?.pity4 ?? null,
    guaranteeNextBefore: sliceBefore?.guaranteeNext ?? null,
    guaranteeNextAfter: sim.guaranteeNext,
    guaranteeFlipped,
    nextPity5: sim.nextPity5,
    nextPity4: sim.nextPity4,
  };
}
