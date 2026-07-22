/**
 * 跃迁：票 + 星琼按 160/张 补足（扣款规划）
 */

import { ResourceService } from './ResourceService.js';
import { CRYSTALS_PER_TICKET } from '../config/warp/warpCatalog.js';
import { t, isZh } from '../i18n/index.js';

/**
 * @param {object} resources
 * @param {string} ticketKey - starRailPass | starRailSpecialPass
 * @param {number} ticketsNeeded - 本次抽卡需要的「等价票数」
 */
export function planPullTicketPayment(resources, ticketKey, ticketsNeeded) {
  const r = resources || {};
  const need = Math.max(0, Math.floor(ticketsNeeded || 0));
  if (!Number.isFinite(need) || need <= 0) {
    return { ticketsNeeded: 0, haveTickets: 0, useTickets: 0, needBuy: 0, crystalsCost: 0, crystalsHave: 0, canPay: false, shortCrystals: 0 };
  }
  const haveTickets = Math.max(0, Math.floor(r[ticketKey] || 0));
  const crystalsHave = Math.max(0, Math.floor(r.crystals || 0));

  const useTickets = Math.min(haveTickets, need);
  const needBuy = need - useTickets;
  const crystalsCost = needBuy * CRYSTALS_PER_TICKET;

  const canPay = ResourceService.hasEnough(r, {
    [ticketKey]: useTickets,
    crystals: crystalsCost,
  });

  return {
    ticketsNeeded: need,
    haveTickets,
    useTickets,
    needBuy,
    crystalsCost,
    crystalsHave,
    canPay,
    shortCrystals: Math.max(0, crystalsCost - crystalsHave),
  };
}

export function applyPullTicketPayment(resources, ticketKey, plan) {
  return ResourceService.deduct(resources, {
    [ticketKey]: plan.useTickets,
    crystals: plan.crystalsCost,
  });
}

export function formatPullInsufficientMessage(plan, ticketLabel) {
  const {
    ticketsNeeded, haveTickets, useTickets, needBuy, crystalsCost, crystalsHave, shortCrystals,
  } = plan;
  const parts = [
    t('warp.pay.have', { label: ticketLabel, n: haveTickets }),
    t('warp.pay.need', { n: ticketsNeeded }),
  ];
  if (needBuy > 0) {
    parts.push(t('warp.pay.after', { u: useTickets, b: needBuy }));
    parts.push(t('warp.pay.jadeRule', { per: CRYSTALS_PER_TICKET, cost: crystalsCost }));
    parts.push(t('warp.pay.jadeNow', { n: crystalsHave }));
    if (shortCrystals > 0) {
      parts.push(t('warp.pay.jadeShort', { n: shortCrystals }));
    }
  } else if (!plan.canPay) {
    parts.push(t('warp.pay.dataError'));
  }
  return parts.join(isZh() ? '；' : '; ');
}
