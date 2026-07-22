/**
 * 批量养成：开拓者 / 宠物经验书、行迹连升、与晋阶链衔接
 */

import { expToPlayerLevel, calcPlayerLevelFromTotalExp, addPlayerExpFromTotal } from '../core/playerExperience.js';
import { MAX_PLAYER_LEVEL } from './PlayerProgressionConstants.js';
import {
  expToPetLevel,
  calcPetLevelFromExp,
  addPetExp,
  getMaxPetOrLcLevel,
  PET_LC_MAX_LEVEL,
} from '../config/starRailLeveling.js';
import { ResourceService } from './ResourceService.js';
import { breakthrough } from './BreakthroughService.js';
import { EXP_PER_TRAVELER_GUIDE, EXP_PER_CHARACTER_MATERIAL } from '../config/growthMaterials.config.js';

/** 宠物批量升级内层循环安全上限（晋阶 + 多段吃材料），防止异常数据死循环 */
const MAX_PET_GROWTH_INNER_STEPS = 3000;

export { EXP_PER_TRAVELER_GUIDE, EXP_PER_CHARACTER_MATERIAL };

function syncPetLevel(pet) {
  const synced = calcPetLevelFromExp(pet.totalExp || 0, pet.breakthroughStage ?? 0);
  return { ...pet, level: synced.level };
}

/** 开拓者：消耗漫游指南，增加累计经验（1 本 = EXP_PER_TRAVELER_GUIDE） */
export function applyTravelerGuides(player, resources, guidesToUse) {
  const g = Math.max(0, Math.floor(guidesToUse || 0));
  const have = Math.floor(resources.travelerGuides || 0);
  const use = Math.min(g, have);
  if (use <= 0) {
    return {
      player,
      resources,
      usedGuides: 0,
      gainedExp: 0,
      expResult: addPlayerExpFromTotal(player.playerTotalExp || 0, 0),
    };
  }
  const gainedExp = use * EXP_PER_TRAVELER_GUIDE;
  const expResult = addPlayerExpFromTotal(player.playerTotalExp || 0, gainedExp);
  const pl = calcPlayerLevelFromTotalExp(expResult.newTotalExp);
  const newPlayer = {
    ...player,
    playerTotalExp: expResult.newTotalExp,
    playerLevel: pl.level,
  };
  const newResources = ResourceService.deduct(resources, { travelerGuides: use });
  return {
    player: newPlayer,
    resources: newResources,
    usedGuides: use,
    gainedExp,
    expResult,
  };
}

/**
 * mode: plus1 | plus10 | materialCap | maxLevel
 * materialCap：用尽漫游指南；maxLevel：仅消耗升到 Lv.80 所需本数
 */
export function applyPlayerGrowthMode(player, resources, mode) {
  const totalExp = player.playerTotalExp || 0;
  const cur = calcPlayerLevelFromTotalExp(totalExp);
  const guides = resources.travelerGuides || 0;
  if (cur.level >= MAX_PLAYER_LEVEL) {
    return applyTravelerGuides(player, resources, 0);
  }

  if (mode === 'materialCap') {
    return applyTravelerGuides(player, resources, guides);
  }
  if (mode === 'maxLevel') {
    const needExp = Math.max(0, expToPlayerLevel(MAX_PLAYER_LEVEL) - totalExp);
    const gn = Math.ceil(needExp / EXP_PER_TRAVELER_GUIDE);
    return applyTravelerGuides(player, resources, Math.min(guides, gn));
  }

  const targetLv = mode === 'plus1'
    ? Math.min(MAX_PLAYER_LEVEL, cur.level + 1)
    : Math.min(MAX_PLAYER_LEVEL, cur.level + 10);
  if (targetLv <= cur.level) return applyTravelerGuides(player, resources, 0);
  const needExp = Math.max(0, expToPlayerLevel(targetLv) - totalExp);
  const guidesNeeded = Math.ceil(needExp / EXP_PER_TRAVELER_GUIDE);
  return applyTravelerGuides(player, resources, Math.min(guides, guidesNeeded));
}

/** 宠物：消耗凝缩以太；必要时自动晋阶（breakthrough）直到可继续升级或材料耗尽 */
export function applyPetGrowthMode(pet, resources, mode) {
  let p = { ...pet };
  let r = { ...resources };
  if ((r.characterMaterials || 0) <= 0) {
    return {
      pet: syncPetLevel(p), resources: r, usedMats: 0, hitStepLimit: false, message: '凝缩以太不足',
    };
  }

  const startLv = calcPetLevelFromExp(p.totalExp || 0, p.breakthroughStage ?? 0).level;
  let targetLevel = PET_LC_MAX_LEVEL;
  if (mode === 'plus1') targetLevel = Math.min(PET_LC_MAX_LEVEL, startLv + 1);
  else if (mode === 'plus10') targetLevel = Math.min(PET_LC_MAX_LEVEL, startLv + 10);

  let usedMats = 0;
  let guard = 0;
  while (guard++ < MAX_PET_GROWTH_INNER_STEPS) {
    const synced = calcPetLevelFromExp(p.totalExp || 0, p.breakthroughStage ?? 0);
    if (synced.level >= targetLevel || synced.level >= PET_LC_MAX_LEVEL) break;

    const cap = getMaxPetOrLcLevel(p.breakthroughStage ?? 0);
    if (synced.level >= cap) {
      const br = breakthrough(p, r);
      if (!br.success) break;
      p = syncPetLevel(br.updatedPet);
      r = br.newResources;
      continue;
    }

    const wantLv = Math.min(targetLevel, cap);
    const needExp = Math.max(0, expToPetLevel(wantLv) - (p.totalExp || 0));
    if (needExp <= 0) break;
    const matsNeed = Math.max(1, Math.ceil(needExp / EXP_PER_CHARACTER_MATERIAL));
    const step = Math.min(matsNeed, r.characterMaterials || 0);
    if (step <= 0) break;

    const addAmt = step * EXP_PER_CHARACTER_MATERIAL;
    const add = addPetExp(p.totalExp || 0, addAmt, p.breakthroughStage ?? 0);
    p = syncPetLevel({ ...p, totalExp: add.newTotalExp });
    r = ResourceService.deduct(r, { characterMaterials: step });
    usedMats += step;
  }

  const hitStepLimit = guard > MAX_PET_GROWTH_INNER_STEPS;

  if (mode === 'materialCap' && (r.characterMaterials || 0) > 0) {
    const step = r.characterMaterials;
    const add = addPetExp(p.totalExp || 0, step * EXP_PER_CHARACTER_MATERIAL, p.breakthroughStage ?? 0);
    p = syncPetLevel({ ...p, totalExp: add.newTotalExp });
    r = ResourceService.deduct(r, { characterMaterials: step });
    usedMats += step;
  }

  return {
    pet: syncPetLevel(p),
    resources: r,
    usedMats,
    hitStepLimit,
    message: hitStepLimit ? '升级步数已达安全上限（数据异常或材料极多）；已停止，可再试一次' : undefined,
  };
}
