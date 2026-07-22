/**
 * 遗器处理辅助
 */

import { getRelicMaxLevel } from '../config/starRailLeveling.js';
import { getEquippedRelics } from '../logic/EquipManager.js';
import { fmtRelic } from './equipUtils.js';

export function findRelicOccupant(pets, relicId, currentPetId) {
  return (pets || []).find(p =>
    p.id !== currentPetId && Object.values(p.equippedRelics || {}).includes(relicId));
}

export function buildEquipRelicChoices(candidates, currentId, pets, currentPetId) {
  return candidates.map(relic => {
    const occupant = findRelicOccupant(pets, relic.id, currentPetId);
    return {
      name: fmtRelic(relic, { equipped: relic.id === currentId, occupantName: occupant?.name }),
      value: relic.id,
    };
  });
}

export function getEnhanceableEquippedRelics(pet, inventory) {
  return getEquippedRelics(pet, inventory).filter(relic => relic.level < getRelicMaxLevel(relic.stars));
}

export function previewDecomposeReward(relic) {
  const cfg = {
    3: { dustBase: 2, dustPerLevel: 1, goldBase: 50, goldPerLevel: 20 },
    4: { dustBase: 4, dustPerLevel: 2, goldBase: 100, goldPerLevel: 50 },
    5: { dustBase: 8, dustPerLevel: 3, goldBase: 200, goldPerLevel: 100 },
  };
  const c = cfg[relic.stars] || cfg[3];
  return {
    relicDust: c.dustBase + c.dustPerLevel * relic.level,
    gold: c.goldBase + c.goldPerLevel * relic.level,
  };
}
