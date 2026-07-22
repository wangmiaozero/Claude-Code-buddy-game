/**
 * 连战编队状态：跨场次继承 HP/MP 与开场连战回复
 */

export function applyTeamCarryState(playerCombatants, carryState, chainRound, startLogs = []) {
  if (!carryState || !playerCombatants?.length) return;

  for (const c of playerCombatants) {
    const st = carryState[c.entityId];
    if (!st) continue;
    c.currentHp = Math.max(0, Math.min(c.maxHp, st.currentHp ?? c.maxHp));
    c.currentMp = Math.max(0, Math.min(c.maxMp, st.currentMp ?? c.currentMp));
  }

  if (chainRound <= 1) return;

  for (const c of playerCombatants) {
    if (c.currentHp <= 0) continue;
    const rate = c.chainHealRate || 0;
    if (rate <= 0) continue;
    const healAmount = Math.max(1, Math.floor(c.maxHp * rate));
    const prevHp = c.currentHp;
    c.currentHp = Math.min(c.maxHp, c.currentHp + healAmount);
    if (c.currentHp > prevHp) {
      startLogs.push(`${c.name} 的光锥效果触发，连战开场恢复了 ${c.currentHp - prevHp} 点生命值`);
    }
  }
}

export function snapshotTeamCarry(playerCombatants) {
  const carry = {};
  for (const c of playerCombatants) {
    carry[c.entityId] = { currentHp: c.currentHp, currentMp: c.currentMp };
  }
  return carry;
}

/** 结算用：参战存活 / 力竭 */
export function snapshotParticipation(playerCombatants) {
  const o = {};
  for (const c of playerCombatants) {
    o[c.entityId] = c.currentHp > 0 ? 'alive' : 'fainted';
  }
  return o;
}
