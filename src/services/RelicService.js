/**
 * 遗器服务：分解 / 强化 / 垃圾判断 / 推荐穿戴
 * 子模块：relicScore（词条评分）
 */

import { DECOMPOSE_RETURN, ENHANCE_COST } from '../config/game.config.js';
import { RELIC_SLOTS } from '../logic/Equipment.js';
import { ResourceService } from './ResourceService.js';
import { PET_TEMPLATES } from '../config/pets.config.js';
import { scoreRelicDetailed, scoreRelic, buildRecommendReason } from './relicScore.js';

export { scoreRelicDetailed, scoreRelic };

// ── 分解 ──────────────────────────────────────────────────────────────────────

export function calcDecomposeReturn(relic) {
  const cfg = DECOMPOSE_RETURN[relic.stars] || DECOMPOSE_RETURN[3];
  return { relicDust: cfg.dustBase + cfg.dustPerLevel * relic.level, gold: cfg.goldBase + cfg.goldPerLevel * relic.level };
}

export function decomposeRelic(relicId, inventory, resources, allPets) {
  const relic = inventory.relics.find(r => r.id === relicId);
  if (!relic) return { success: false, message: '遗器不存在' };
  if (relic.locked) return { success: false, message: '已锁定的遗器无法分解，请先解锁' };
  const isEquipped = allPets.some(pet => Object.values(pet.equippedRelics || {}).includes(relicId));
  if (isEquipped) return { success: false, message: '已穿戴的遗器无法分解，请先卸下' };

  const returns = calcDecomposeReturn(relic);
  return {
    success: true,
    message: `分解成功！获得 遗器尘埃 ×${returns.relicDust}，金币 ×${returns.gold}`,
    returns,
    newResources: ResourceService.add(resources, returns),
    newRelics: inventory.relics.filter(r => r.id !== relicId),
  };
}

export function decomposeRelics(relicIds, inventory, resources, allPets) {
  let currentResources = resources;
  let currentRelics = [...inventory.relics];
  let totalDust = 0, totalGold = 0, skipped = 0;
  const decomposed = [];

  for (const id of relicIds) {
    const relic = currentRelics.find(r => r.id === id);
    if (!relic || relic.locked) { skipped++; continue; }
    const isEquipped = allPets.some(pet => Object.values(pet.equippedRelics || {}).includes(id));
    if (isEquipped) { skipped++; continue; }
    const returns = calcDecomposeReturn(relic);
    totalDust += returns.relicDust;
    totalGold += returns.gold;
    currentRelics = currentRelics.filter(r => r.id !== id);
    decomposed.push(id);
  }

  if (decomposed.length === 0) return { success: false, message: `没有可分解的遗器（跳过 ${skipped} 件）` };
  currentResources = ResourceService.add(currentResources, { relicDust: totalDust, gold: totalGold });

  return {
    success: true,
    message: `批量分解 ${decomposed.length} 件，获得 遗器尘埃 ×${totalDust}，金币 ×${totalGold}${skipped > 0 ? `（跳过 ${skipped} 件）` : ''}`,
    decomposedCount: decomposed.length, skipped,
    returns: { relicDust: totalDust, gold: totalGold },
    newResources: currentResources,
    newRelics: currentRelics,
  };
}

// ── 强化 ──────────────────────────────────────────────────────────────────────

export function calcEnhanceCost(relic, targetLevel) {
  const cfg = ENHANCE_COST[relic.stars] || ENHANCE_COST[3];
  const steps = Math.floor((targetLevel - relic.level) / 3);
  return { relicDust: cfg[0] * steps, gold: cfg[1] * steps };
}

export function checkEnhanceCost(relic, targetLevel, resources) {
  const cost = calcEnhanceCost(relic, targetLevel);
  return { cost, hasEnough: ResourceService.hasEnough(resources, cost) };
}

// ── 垃圾遗器 ──────────────────────────────────────────────────────────────────

const PRIORITY_STATS = new Set(['crit_rate', 'crit_dmg', 'atk_pct', 'hp_pct', 'def_pct', 'spd', 'atk_flat', 'hp_flat']);

export function isJunkRelic(relic, petRole = null) {
  if (relic.locked || relic.stars > 3 || relic.level > 0) return false;
  const hasPriorityMain = PRIORITY_STATS.has(relic.mainStat.key);
  const hasPrioritySub  = relic.subStats.some(s => PRIORITY_STATS.has(s.key));
  if (!hasPriorityMain && !hasPrioritySub) return true;
  if (petRole && scoreRelicDetailed(relic, petRole).tier === 'D') return true;
  return false;
}

export function filterJunkRelics(relics, allPets, petRole = null) {
  const equippedIds = new Set(allPets.flatMap(pet => Object.values(pet.equippedRelics || {}).filter(Boolean)));
  return relics.filter(r => !equippedIds.has(r.id) && !r.locked && isJunkRelic(r, petRole));
}

export function filterDecomposable(relics, allPets, opts = {}) {
  const equippedIds = new Set(allPets.flatMap(pet => Object.values(pet.equippedRelics || {}).filter(Boolean)));
  return relics.filter(r => {
    if (r.locked || equippedIds.has(r.id)) return false;
    if (opts.stars && r.stars !== opts.stars) return false;
    if (opts.junkOnly && !isJunkRelic(r)) return false;
    return true;
  });
}

// ── 推荐穿戴 ──────────────────────────────────────────────────────────────────

export function detectPetRole(pet) {
  const spec = pet.specialization || 'balanced';
  if (spec === 'burst') return 'atk';
  if (spec === 'tempo') return 'spd';
  if (spec === 'control') return 'support';
  if (spec === 'sustain') {
    const tpl = PET_TEMPLATES[pet.speciesId];
    if (!tpl) return 'tank';
    return tpl.baseStats.def >= 95 || tpl.baseStats.hp >= 110 ? 'tank' : 'support';
  }
  const tpl = PET_TEMPLATES[pet.speciesId];
  if (!tpl) return 'atk';
  const { atk, hp, def, spd } = tpl.baseStats;
  if (spd >= 110) return 'spd';
  if (def >= 100 || hp >= 120) return 'tank';
  if (atk >= 100) return 'atk';
  return 'atk';
}

export function recommendEquipment(pet, inventory) {
  const role = detectPetRole(pet);
  const equippedIds = new Set(Object.values(pet.equippedRelics || {}).filter(Boolean));
  const recommendations = [];

  for (const slot of RELIC_SLOTS) {
    const candidates = (inventory.relics || []).filter(r => r.slot === slot);
    if (!candidates.length) continue;
    const scored = candidates.map(r => ({ relic: r, score: scoreRelic(r, role), isCurrentlyEquipped: equippedIds.has(r.id) }))
      .sort((a, b) => b.score - a.score);
    const best = scored[0];
    const currentId = pet.equippedRelics?.[slot];
    const current = currentId ? candidates.find(r => r.id === currentId) : null;
    const currentScore = current ? scoreRelic(current, role) : 0;

    if (!best.relic.locked || best.isCurrentlyEquipped) {
      const improvement = best.score - currentScore;
      recommendations.push({
        slot, relic: best.relic, score: best.score, currentScore, improvement,
        reason: buildRecommendReason(best.relic, role, improvement),
        isUpgrade: improvement > 0, isLocked: best.relic.locked,
      });
    }
  }
  return { recommendations, role };
}
