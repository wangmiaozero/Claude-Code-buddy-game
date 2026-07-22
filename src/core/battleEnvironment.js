/**
 * 终局/关卡环境：可配置增益、敌方词缀、湍流等，写入 combatant 与 battleCtx
 */

/**
 * @param {object} env
 * @param {number} [env.playerAtkPct] 我方造成伤害乘区（加算）
 * @param {number} [env.playerSpdPct]
 * @param {number} [env.enemyDamageTakenPct] 敌方承伤（加算，负数为易伤）
 * @param {number} [env.enemyAtkPct]
 * @param {number} [env.playerDamageTakenPct] 我方承伤
 * @param {string} [env.weaknessBonusElement] 末日幻影：该属性攻击对 Boss 额外易伤
 * @param {number} [env.weaknessBonusPct]
 */
export function attachEnvironmentToCombatants(env, playerCombatants, enemyFrontline, playerSummons, enemySummons) {
  if (!env) return;
  const pOut = 1 + (env.playerAtkPct || 0);
  const pSpd = 1 + (env.playerSpdPct || 0);
  const pIn = 1 + (env.playerDamageTakenPct || 0);
  const eOut = 1 + (env.enemyAtkPct || 0);
  const eTaken = 1 + (env.enemyDamageTakenPct || 0);

  for (const c of [...(playerCombatants || []), ...(playerSummons || [])]) {
    c._envOutgoingMult = (c._envOutgoingMult ?? 1) * pOut;
    c.spd = Math.max(1, Math.floor(c.spd * pSpd));
    c._envIncomingMult = (c._envIncomingMult ?? 1) * pIn;
  }
  for (const c of [...(enemyFrontline || []), ...(enemySummons || [])]) {
    c._envOutgoingMult = (c._envOutgoingMult ?? 1) * eOut;
    c._envDamageTakenMult = (c._envDamageTakenMult ?? 1) * eTaken;
  }
}

export function applyEnvOutgoingDamage(attacker, defender, finalDamage, battleCtx) {
  let d = finalDamage;
  if (attacker._envOutgoingMult) d = Math.floor(d * attacker._envOutgoingMult);
  // 敌方承伤乘区在 applyIncomingDamage 与 _envDamageTakenMult 统一处理
  if (!defender.isPlayer && defender.isBoss && battleCtx?.environment?.weaknessBonusElement) {
    const w = battleCtx.environment.weaknessBonusElement;
    const pct = battleCtx.environment.weaknessBonusPct ?? 0.12;
    if (attacker.element === w) d = Math.floor(d * (1 + pct));
  }
  return Math.max(1, d);
}

export function getTurbulenceLogsAndApply(battleCtx, actionIdx) {
  const env = battleCtx?.environment;
  if (!env?.turbulenceEvery || actionIdx <= 0 || actionIdx % env.turbulenceEvery !== 0) return [];
  const msg = env.turbulenceMessage || '【湍流】环境效果搅动，双方能量微涨';
  const bump = env.turbulenceEnergyBump ?? 3;
  for (const u of battleCtx._turbulenceTargets || []) {
    if (u.currentHp > 0) u.currentEnergy = Math.min(u.maxEnergy ?? 100, (u.currentEnergy || 0) + bump);
  }
  return [msg];
}

export function registerTurbulenceTargets(battleCtx, playerCombatants, enemyFrontline) {
  if (!battleCtx?.environment?.turbulenceEvery) return;
  battleCtx._turbulenceTargets = [...(playerCombatants || []), ...(enemyFrontline || [])].filter(u => u.currentHp > 0);
}
