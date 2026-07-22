/**
 * 新手开局：随机多宠（优先不同种族）
 */

import { getAllPetTemplates } from '../config/pets.config.js';
import { pickRandom, weightedRandom } from '../utils/random.js';
import { RARITY_RATES, PERSONALITIES } from '../config/game.config.js';

/**
 * @param {number} count 编队人数（默认 4）
 * @returns {object[]} 宠物模板列表
 */
export function pickStarterTemplates(count = 4) {
  const all = getAllPetTemplates();
  const shuffled = [...all].sort(() => Math.random() - 0.5);
  const out = [];
  const seen = new Set();
  for (const t of shuffled) {
    if (out.length >= count) break;
    if (!seen.has(t.id)) {
      seen.add(t.id);
      out.push(t);
    }
  }
  while (out.length < count) {
    out.push(pickRandom(all));
  }
  return out.slice(0, count);
}

export function rollStarterRarity() {
  const rarities = Object.keys(RARITY_RATES);
  const weights = rarities.map(r => RARITY_RATES[r]);
  return weightedRandom(rarities, weights);
}

export function rollPersonality() {
  return pickRandom(PERSONALITIES);
}
