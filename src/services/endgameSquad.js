/**
 * 终局编队校验：分半区 / 多节点 / 命途多样性
 */

import { getPathForSpecies } from '../config/paths.config.js';

export function validateEndgameSquad(teamPets, env) {
  if (!env) return { ok: true };
  if (env.minTeamSize && teamPets.length < env.minTeamSize) {
    return { ok: false, message: `需要至少 ${env.minTeamSize} 只宠物参战` };
  }
  if (env.requiresDistinctPaths) {
    const paths = [...new Set(teamPets.map(p => p.battlePath || getPathForSpecies(p.speciesId)))];
    if (paths.length < env.requiresDistinctPaths) {
      return { ok: false, message: `需要至少 ${env.requiresDistinctPaths} 种不同命途` };
    }
  }
  if (env.stageRule === 'half_zone_paths_2' && teamPets.length >= 4) {
    const h1 = teamPets.slice(0, 2).map(p => p.battlePath || getPathForSpecies(p.speciesId));
    const h2 = teamPets.slice(2, 4).map(p => p.battlePath || getPathForSpecies(p.speciesId));
    if (new Set(h1).size < 2 || new Set(h2).size < 2) {
      return { ok: false, message: '分半区：前 2 槽与后 2 槽各需至少 2 种不同命途' };
    }
  }
  return { ok: true };
}
