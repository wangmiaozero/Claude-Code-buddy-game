/**
 * 装备管理器 — 穿脱逻辑、套装加成、属性汇总
 */

import { RELIC_SETS, RELIC_SLOTS, getLCEffect, calcLCEnhancedStats } from './Equipment.js';

function emptyEquipmentSlots() {
  return {
    head: null,
    hand: null,
    body: null,
    feet: null,
    orb: null,
    rope: null,
  };
}

export function buildRelicRef(relic) {
  if (!relic) return null;
  return {
    id: typeof relic.id === 'string' ? relic.id : null,
    slot: relic.slot ?? null,
    setId: relic.setId ?? null,
    stars: Number.isFinite(relic.stars) ? relic.stars : null,
    level: Number.isFinite(relic.level) ? relic.level : null,
    mainStatKey: relic.mainStat?.key ?? null,
    createdAt: Number.isFinite(relic.createdAt) ? relic.createdAt : null,
  };
}

export function buildLightConeRef(lightCone) {
  if (!lightCone) return null;
  return {
    id: typeof lightCone.id === 'string' ? lightCone.id : null,
    templateId: lightCone.templateId ?? null,
    stars: Number.isFinite(lightCone.stars) ? lightCone.stars : null,
    superimposition: Number.isFinite(lightCone.superimposition) ? lightCone.superimposition : null,
    level: Number.isFinite(lightCone.level) ? lightCone.level : null,
    createdAt: Number.isFinite(lightCone.createdAt) ? lightCone.createdAt : null,
  };
}

export function syncEquipmentRefs(pet, inventory) {
  const equippedRelicRefs = { ...emptyEquipmentSlots() };
  for (const slot of RELIC_SLOTS) {
    const id = pet.equippedRelics?.[slot];
    const relic = id ? inventory?.relics?.find(item => item.id === id) : null;
    equippedRelicRefs[slot] = buildRelicRef(relic);
  }

  const equippedLightConeRef = buildLightConeRef(getEquippedLightCone(pet, inventory));

  return {
    ...pet,
    equippedRelicRefs,
    equippedLightConeRef,
  };
}

// ── 遗器穿脱 ──────────────────────────────────────────────────────────────────

export function getEquippedRelics(pet, inventory) {
  if (!pet.equippedRelics || !inventory?.relics) return [];
  return RELIC_SLOTS
    .map(slot => {
      const id = pet.equippedRelics[slot];
      return id ? inventory.relics.find(r => r.id === id) : null;
    })
    .filter(Boolean);
}

export function getEquippedLightCone(pet, inventory) {
  if (!pet?.equippedLightCone || !inventory?.lightCones) return null;
  return inventory.lightCones.find(lc => lc.id === pet.equippedLightCone) || null;
}

/**
 * 装备遗器
 * @param {object} pet - 当前宠物
 * @param {string} relicId
 * @param {object} inventory
 * @param {object[]} [allPets] - 传入时检查全局唯一性；不传则跳过检查
 * @returns {{ success, updatedPet, unequippedRelicId, occupiedByPetId? }}
 */
export function equipRelic(pet, relicId, inventory, allPets) {
  const relic = inventory.relics.find(r => r.id === relicId);
  if (!relic) return { success: false, message: '遗器不存在' };

  // 全局唯一性检查：遗器是否已装备在其他宠物身上
  if (allPets) {
    const other = allPets.find(p =>
      p.id !== pet.id &&
      Object.values(p.equippedRelics || {}).includes(relicId)
    );
    if (other) {
      return {
        success: false,
        message: `该遗器已装备在「${other.name}」身上，无法同时装备`,
        occupiedByPetId: other.id,
        occupiedByPetName: other.name,
      };
    }
  }

  const oldId = pet.equippedRelics?.[relic.slot] ?? null;
  const updatedPet = syncEquipmentRefs({
    ...pet,
    equippedRelics: { ...(pet.equippedRelics || {}), [relic.slot]: relicId },
  }, inventory);
  return { success: true, updatedPet, unequippedRelicId: oldId };
}

export function unequipRelic(pet, slot) {
  const oldId = pet.equippedRelics?.[slot];
  if (!oldId) return { success: false, message: '该部位没有遗器' };
  return {
    success: true,
    updatedPet: {
      ...pet,
      equippedRelics: { ...pet.equippedRelics, [slot]: null },
      equippedRelicRefs: { ...(pet.equippedRelicRefs || emptyEquipmentSlots()), [slot]: null },
    },
    unequippedRelicId: oldId,
  };
}

// ── 光锥穿脱 ──────────────────────────────────────────────────────────────────

export function equipLightCone(pet, lcId, inventory) {
  const lc = inventory.lightCones.find(l => l.id === lcId);
  if (!lc) return { success: false, message: '光锥不存在' };
  const oldId = pet.equippedLightCone ?? null;
  return {
    success: true,
    updatedPet: {
      ...pet,
      equippedLightCone: lcId,
      equippedLightConeRef: buildLightConeRef(lc),
    },
    unequippedLcId: oldId,
  };
}

export function unequipLightCone(pet) {
  if (!pet.equippedLightCone) return { success: false, message: '没有装备光锥' };
  return {
    success: true,
    updatedPet: { ...pet, equippedLightCone: null, equippedLightConeRef: null },
    unequippedLcId: pet.equippedLightCone,
  };
}

// ── 套装加成 ──────────────────────────────────────────────────────────────────

export function calcSetBonuses(equippedRelics) {
  const count = {};
  for (const r of equippedRelics) count[r.setId] = (count[r.setId] || 0) + 1;

  const bonuses = [];
  for (const [setId, n] of Object.entries(count)) {
    const set = RELIC_SETS[setId];
    if (!set) continue;
    if (n >= 2 && set.bonus2) bonuses.push({ setId, pieces: 2, setName: set.name, ...set.bonus2 });
    if (n >= 4 && set.bonus4) bonuses.push({ setId, pieces: 4, setName: set.name, ...set.bonus4 });
  }
  return { bonuses, setCount: count };
}

// ── 装备属性汇总 ──────────────────────────────────────────────────────────────

/**
 * 汇总宠物所有装备提供的属性加成
 * @returns {object} flat 加成 + pct 加成 + 特殊效果列表
 */
export function calcEquipmentStats(pet, inventory) {
  const relics = getEquippedRelics(pet, inventory);
  const stats = {
    hp_flat: 0, hp_pct: 0,
    atk_flat: 0, atk_pct: 0,
    def_flat: 0, def_pct: 0,
    spd: 0,
    crit_rate: 0, crit_dmg: 0,
    elem_dmg: 0,
    effect_hit: 0, effect_res: 0,
    break_dmg: 0, toughness_eff: 0, action_delay: 0,
    gold_bonus: 0, exp_bonus: 0,
  };

  // 遗器主属性 + 副词条
  for (const relic of relics) {
    _addStat(stats, relic.mainStat.key, relic.mainStat.value);
    for (const sub of relic.subStats) _addStat(stats, sub.key, sub.value);
  }

  // 套装加成
  const { bonuses } = calcSetBonuses(relics);
  for (const b of bonuses) _addStat(stats, b.type, b.value);

  // 光锥基础属性（含强化加成）
  const lcEffects = [];
  if (pet.equippedLightCone && inventory?.lightCones) {
    const lc = getEquippedLightCone(pet, inventory);
    if (lc) {
      const enhanced = calcLCEnhancedStats(lc);
      stats.hp_flat  += enhanced.hp;
      stats.atk_flat += enhanced.atk;
      stats.def_flat += enhanced.def;
      const eff = getLCEffect(lc);
      if (eff.type) lcEffects.push(eff);
      // crit_boost 直接叠加到属性
      if (eff.type === 'crit_boost') {
        stats.crit_rate += (eff.crit_rate || 0) * 100;
        stats.crit_dmg  += (eff.crit_dmg  || 0) * 100;
      }
      if (eff.type === 'elem_dmg') stats.elem_dmg += (eff.value || 0) * 100;
      // v1.0.26 新增光锥效果
      if (eff.type === 'divine_strike') {
        stats.atk_pct  += (eff.atk_pct  || 0) * 100;
        stats.elem_dmg += (eff.elem_dmg || 0) * 100;
      }
      if (eff.type === 'control_boost') {
        stats.effect_hit += (eff.effect_hit || 0) * 100;
      }
      if (eff.type === 'undying') {
        stats.hp_pct += (eff.hp_pct || 0) * 100;
      }
      if (eff.type === 'warp_dawn' || eff.type === 'warp_game' || eff.type === 'warp_along_shore' || eff.type === 'warp_sword_body') {
        stats.crit_dmg += (eff.crit_dmg || 0) * 100;
      }
      if (eff.type === 'warp_night') {
        stats.atk_pct += (eff.atk_pct || 0) * 100;
      }
      if (eff.type === 'warp_fate') {
        stats.def_pct += (eff.def_pct || 0) * 100;
      }
      if (eff.type === 'warp_past_self') {
        _addStat(stats, 'break_dmg', eff.break_dmg || 0);
        _addStat(stats, 'effect_hit', eff.effect_hit || 0);
      }
      if (eff.type === 'warp_eyes_closed') {
        _addStat(stats, 'hp_pct', eff.hp_pct || 0);
        _addStat(stats, 'def_pct', eff.def_pct || 0);
        _addStat(stats, 'effect_res', eff.effect_res || 0);
      }
      if (eff.type === 'warp_sword_body') {
        _addStat(stats, 'atk_pct', eff.atk_pct || 0);
      }
    }
  }

  return { stats, lcEffects };
}

function _addStat(stats, key, value) {
  if (key in stats) {
    stats[key] += normalizeStatValue(key, value);
  }
}

function normalizeStatValue(key, value) {
  const pctKeys = new Set([
    'hp_pct', 'atk_pct', 'def_pct',
    'crit_rate', 'crit_dmg',
    'elem_dmg', 'effect_hit', 'effect_res',
    'break_dmg', 'toughness_eff', 'action_delay',
    'gold_bonus', 'exp_bonus',
  ]);

  if (!pctKeys.has(key)) return value;
  return Math.abs(value) <= 1 ? value * 100 : value;
}

/**
 * 将装备属性叠加到战斗基础属性上
 * @param {object} baseStats - calcAllStats 返回的属性对象
 * @param {object} equipStats - calcEquipmentStats 返回的 stats
 * @returns {object} 最终属性
 */
export function applyEquipmentToStats(baseStats, equipStats) {
  const s = equipStats;
  const hpMult  = 1 + (s.hp_pct  || 0) / 100;
  const atkMult = 1 + (s.atk_pct || 0) / 100;
  const defMult = 1 + (s.def_pct || 0) / 100;

  return {
    ...baseStats,
    hp:      Math.floor((baseStats.hp  + (s.hp_flat  || 0)) * hpMult),
    atk:     Math.floor((baseStats.atk + (s.atk_flat || 0)) * atkMult),
    def:     Math.floor((baseStats.def + (s.def_flat || 0)) * defMult),
    spd:     baseStats.spd + (s.spd || 0),
    crit:    Math.min(100, baseStats.crit + (s.crit_rate || 0)),
    critDmg: baseStats.critDmg + (s.crit_dmg || 0),
  };
}

export function getEquipmentRewardBonuses(pet, inventory) {
  const { stats } = calcEquipmentStats(pet, inventory);
  return {
    expBonus: (stats.exp_bonus || 0) / 100,
    goldBonus: (stats.gold_bonus || 0) / 100,
  };
}

export function getLightConeEffectValue(lcEffects, type) {
  return lcEffects.find(effect => effect.type === type) || null;
}
