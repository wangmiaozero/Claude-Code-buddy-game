/**
 * 编队战斗宠物经验分配权重（参战 / 力竭 / 编队外）
 */

const W_ALIVE = 1;
const W_FAINT = 0.55;
const W_BENCH = 0.35;

/** 编队 2 只及以上时，非队长参战存活的经验权重（相对队长 1.0） */
export const DEFAULT_SUBSTITUTE_EXP_MULT = 0.82;

/**
 * @param {object} [options]
 * @param {string} [options.leaderId] - 队长；默认 teamPets[0]
 * @param {number} [options.substituteMult] - 非队长存活权重；默认见 DEFAULT_SUBSTITUTE_EXP_MULT；传 1 则与队长相同
 * @returns {number[]} 与 teamPets 对齐的占比系数（总和为 1）
 */
export function buildPetExpFractions(teamPets, participation = {}, benchIds = null, options = {}) {
  const leaderId = options.leaderId ?? teamPets[0]?.id;
  let subMult = options.substituteMult;
  if (subMult == null && teamPets.length > 1) subMult = DEFAULT_SUBSTITUTE_EXP_MULT;
  if (subMult == null) subMult = 1;

  const weights = teamPets.map(pet => {
    if (benchIds?.has(pet.id)) return W_BENCH;
    const st = participation[pet.id];
    if (st === 'fainted') return W_FAINT;
    if (leaderId != null && pet.id !== leaderId && subMult < 1) return subMult;
    return W_ALIVE;
  });
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  return weights.map(w => w / sum);
}
