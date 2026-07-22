/**
 * 跃迁：扣票、写存档、去重、星琼换票
 */

import { v4 as uuidv4 } from 'uuid';
import { createPet, createWarpState } from '../models/SaveData.js';
import { PET_TEMPLATES } from '../config/pets.config.js';
import { RARITY } from '../config/game.config.js';
import { ResourceService } from './ResourceService.js';
import { simulatePull, describeLcName } from './warpPullEngine.js';
import { superimposeLC } from '../logic/Equipment.js';
import {
  CRYSTALS_PER_TICKET,
  TICKET,
  POOL_TYPES,
} from '../config/warp/warpCatalog.js';
import { now } from '../utils/time.js';
import {
  planPullTicketPayment,
  applyPullTicketPayment,
  formatPullInsufficientMessage,
} from './warpPullPayment.js';
import { enrichWarpPullRow } from './warpPullEnrichment.js';

const RARITY_MAP = {
  mythic: RARITY.MYTHIC,
  legendary: RARITY.LEGENDARY,
  epic: RARITY.EPIC,
  sr: RARITY.SR,
  rare: RARITY.RARE,
  common: RARITY.COMMON,
};

function templateToRarity(tpl) {
  return RARITY_MAP[tpl.rarityBias] || RARITY.SR;
}

export function mergeWarpState(raw) {
  const d = createWarpState();
  if (!raw || typeof raw !== 'object') return d;
  return {
    beginner: { ...d.beginner, ...(raw.beginner || {}) },
    standard: { ...d.standard, ...(raw.standard || {}) },
    limitedChar: { ...d.limitedChar, ...(raw.limitedChar || {}) },
    limitedLc: { ...d.limitedLc, ...(raw.limitedLc || {}) },
  };
}

function rarityLabel(tier) {
  if (tier === 5) return '5★';
  if (tier === 4) return '4★';
  return '3★';
}

function applyPet(saveData, speciesId, personality, tier) {
  const tpl = PET_TEMPLATES[speciesId];
  if (!tpl) return { error: `未知种族：${speciesId}` };
  const rarity = templateToRarity(tpl);
  const dup = saveData.pets.find(p => p.speciesId === speciesId);
  if (dup) {
    const eidolon = Math.min(6, (dup.eidolon || 0) + 1);
    const pets = saveData.pets.map(p =>
      p.id === dup.id ? { ...p, eidolon } : p
    );
    return {
      saveData: { ...saveData, pets },
      lines: [`重复角色/宠物「${tpl.name}」→ 星魂 +1（当前 ${eidolon} 魂）`],
      record: { kind: 'pet_dup', speciesId, name: tpl.name, tier, eidolon },
    };
  }
  const pet = createPet(tpl, tpl.name, rarity, personality);
  return {
    saveData: { ...saveData, pets: [...saveData.pets, pet] },
    lines: [`获得伙伴「${tpl.name}」(${rarityLabel(tier)})`],
    record: { kind: 'pet', speciesId, petId: pet.id, name: tpl.name, tier },
  };
}

function applyLc(saveData, lc, tier) {
  const same = saveData.inventory.lightCones.filter(x => x.templateId === lc.templateId);
  if (same.length) {
    const target = same[0];
    if (target.superimposition >= 5) {
      const resources = ResourceService.add(saveData.player.resources, { relicDust: 50 });
      return {
        saveData: { ...saveData, player: { ...saveData.player, resources } },
        lines: [`光锥「${describeLcName(lc.templateId)}」叠影已满 → 遗器尘埃 +50`],
        record: { kind: 'lc_full', templateId: lc.templateId, name: describeLcName(lc.templateId), tier },
      };
    }
    const merged = superimposeLC(target);
    const lightCones = saveData.inventory.lightCones.map(x => x.id === target.id ? merged : x);
    return {
      saveData: { ...saveData, inventory: { ...saveData.inventory, lightCones } },
      lines: [`重复光锥「${describeLcName(lc.templateId)}」→ 叠影 ${merged.superimposition}/5`],
      record: { kind: 'lc_dup', templateId: lc.templateId, name: describeLcName(lc.templateId), tier },
    };
  }
  return {
    saveData: {
      ...saveData,
      inventory: { ...saveData.inventory, lightCones: [...saveData.inventory.lightCones, lc] },
    },
    lines: [`获得光锥「${describeLcName(lc.templateId)}」(${rarityLabel(tier)})`],
    record: { kind: 'lc', templateId: lc.templateId, lcId: lc.id, name: describeLcName(lc.templateId), tier },
  };
}

function applyReward(saveData, tier, reward) {
  if (reward.kind === 'lc') {
    return applyLc(saveData, reward.lc, tier);
  }
  return applyPet(saveData, reward.speciesId, reward.personality, tier);
}

function ticketResourceLabel(key) {
  return key === TICKET.special ? '星轨专票' : '星轨通票';
}

export class WarpService {
  /** 星琼换票：可批量，160 星琼/张 */
  static exchangeTicketsBatch(saveData, which, count) {
    const key = which === 'special' ? TICKET.special : TICKET.pass;
    const n = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
    if (n <= 0) return { ok: false, message: '兑换数量无效（须为 ≥1 的整数）' };
    const cost = n * CRYSTALS_PER_TICKET;
    const res = saveData.player.resources;
    if (!ResourceService.hasEnough(res, { crystals: cost })) {
      const have = Math.floor(res.crystals || 0);
      const short = Math.max(0, cost - have);
      return {
        ok: false,
        message: `星琼不足：兑换 ${n} 张需要 ${cost}，当前 ${have}，还差 ${short}`,
      };
    }
    const next = ResourceService.add(ResourceService.deduct(res, { crystals: cost }), { [key]: n });
    const label = ticketResourceLabel(key);
    return {
      ok: true,
      saveData: { ...saveData, player: { ...saveData.player, resources: next } },
      message: `已用 ${cost} 星琼兑换 ${n} 张${label}`,
    };
  }

  static exchangeTicket(saveData, which) {
    return WarpService.exchangeTicketsBatch(saveData, which, 1);
  }

  static pull(saveData, poolType, opts = {}) {
    const rng = opts.rng || Math.random;
    const { bannerCharId, bannerLcId, count = 1 } = opts;
    const wState = mergeWarpState(saveData.warpState);
    const ticketKey = poolType === POOL_TYPES.limitedChar || poolType === POOL_TYPES.limitedLc
      ? TICKET.special
      : TICKET.pass;

    if (poolType === POOL_TYPES.beginner) {
      if (wState.beginner?.completed) return { ok: false, message: '新手跃迁已结束' };
      const rem = 50 - (wState.beginner?.pullsUsed || 0);
      if (count > rem) return { ok: false, message: `新手池仅剩 ${rem} 抽` };
    }

    const totalCost = poolType === POOL_TYPES.beginner && count === 10
      ? 8
      : count;

    const payPlan = planPullTicketPayment(saveData.player.resources, ticketKey, totalCost);
    if (!payPlan.canPay) {
      return {
        ok: false,
        message: formatPullInsufficientMessage(payPlan, ticketResourceLabel(ticketKey)),
        code: 'INSUFFICIENT_WARP_COST',
      };
    }

    let next = { ...saveData };
    const resources = applyPullTicketPayment(next.player.resources, ticketKey, payPlan);
    next = { ...next, player: { ...next.player, resources } };

    const poolSlice = poolType === POOL_TYPES.beginner
      ? { ...wState.beginner }
      : poolType === POOL_TYPES.standard
        ? { ...wState.standard }
        : poolType === POOL_TYPES.limitedChar
          ? { ...wState.limitedChar }
          : { ...wState.limitedLc };

    const results = [];
    const lines = [];

    for (let i = 0; i < count; i++) {
      if (poolType === POOL_TYPES.beginner) {
        if (poolSlice.pullsUsed >= 50) break;
        poolSlice.pullsUsed += 1;
      }

      const sliceBefore = {
        pity5: poolSlice.pity5 || 0,
        pity4: poolSlice.pity4 || 0,
        guaranteeNext: poolSlice.guaranteeNext,
      };

      const sim = simulatePull({
        poolType,
        bannerCharId,
        bannerLcId,
        warpState: poolSlice,
        rng,
      });

      poolSlice.pity5 = sim.nextPity5;
      poolSlice.pity4 = sim.nextPity4;
      if (poolType === POOL_TYPES.limitedChar || poolType === POOL_TYPES.limitedLc) {
        poolSlice.guaranteeNext = sim.guaranteeNext;
      }

      const applied = applyReward(next, sim.tier, sim.reward);
      if (applied.error) return { ok: false, message: applied.error };
      next = applied.saveData;
      lines.push(...applied.lines);
      const baseRecord = {
        ...applied.record,
        tier: sim.tier,
        starLabel: rarityLabel(sim.tier),
      };
      const row = enrichWarpPullRow(
        { poolType, bannerCharId, bannerLcId, sliceBefore },
        sim,
        baseRecord,
      );
      results.push(row);

      if (poolType === POOL_TYPES.beginner) {
        if (sim.tier === 5) poolSlice.completed = true;
        if (poolSlice.pullsUsed >= 50) poolSlice.completed = true;
      }
    }

    const outWarp = { ...wState };
    if (poolType === POOL_TYPES.beginner) {
      outWarp.beginner = poolSlice;
    } else if (poolType === POOL_TYPES.standard) {
      outWarp.standard = poolSlice;
    } else if (poolType === POOL_TYPES.limitedChar) {
      outWarp.limitedChar = poolSlice;
    } else {
      outWarp.limitedLc = poolSlice;
    }

    const hist = [...(saveData.warpHistory || [])];
    hist.push({
      id: uuidv4(),
      at: now(),
      poolType,
      bannerCharId,
      bannerLcId,
      count,
      results,
    });
    if (hist.length > 200) hist.splice(0, hist.length - 200);

    next = { ...next, warpState: outWarp, warpHistory: hist };
    return { ok: true, saveData: next, lines, results, ticketPayment: payPlan };
  }
}
