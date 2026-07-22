/**
 * 新号一次性：资源 + 首宠光锥 + 背包遗器样例（不强制穿满，便于玩家自己点遗器界面）
 */

import { createRelic, enhanceRelic, createLightCone, enhanceLightCone } from '../logic/Equipment.js';

const BONUS = {
  gold: 2800,
  skillBooks: 10,
  relicDust: 80,
  lightConeCores: 12,
  crystals: 18,
};

export function applyOnboardingStarterPack(saveData) {
  const inv = saveData.inventory;
  const first = saveData.pets[0];
  if (!first) return saveData;

  const res = { ...saveData.player.resources };
  for (const [k, v] of Object.entries(BONUS)) {
    res[k] = (res[k] || 0) + v;
  }

  const lc = enhanceLightCone(createLightCone('pet_starter', 1), 0);
  inv.lightCones.push(lc);
  const equippedFirst = {
    ...first,
    equippedLightCone: lc.id,
    equippedLightConeRef: {
      id: lc.id,
      templateId: lc.templateId,
      stars: lc.stars,
      superimposition: lc.superimposition,
      createdAt: lc.createdAt,
    },
  };

  const sampleSlots = [
    ['head', 'crit_set'],
    ['hand', 'crit_set'],
    ['body', 'crit_set'],
  ];
  for (const [slot, setId] of sampleSlots) {
    inv.relics.push(enhanceRelic(createRelic(slot, setId, 3), 0));
  }

  return {
    ...saveData,
    player: { ...saveData.player, resources: res },
    pets: saveData.pets.map((p, i) => (i === 0 ? equippedFirst : p)),
  };
}
