/**
 * 跃迁首批角色：神君段数、暴伤/暴率修正（从 battleSkill 拆出以控制单文件行数）
 */

export function computeWarpHitCount(skill, battleCtx) {
  let hits = skill.effect?.hits || 1;
  if (skill.effect?.hitsFromLord && battleCtx?.jingLord) {
    hits = Math.max(1, battleCtx.jingLord.segments || 3);
  }
  return hits;
}

export function computeWarpCrit(attacker, attackerStats, battleCtx) {
  const critDmgUse = attacker.critDmg
    + (attacker.sparkleCritDmgBonus || 0)
    + (battleCtx?.partyCritFromGame?.critDmgFlat || 0);
  let critRateUse = attackerStats.crit;
  if (battleCtx?.partyCritFromGame && attacker.isPlayer) {
    critRateUse += (battleCtx.partyCritFromGame.ratePct || 0) * 100;
  }
  return {
    critDmgUse,
    critRateUse: Math.max(0, Math.min(100, critRateUse)),
  };
}
