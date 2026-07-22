/**
 * 受击伤害与护盾结算（供 battleSkill / DoT / 击破等复用）
 */

export function applyIncomingDamage(defender, amount) {
  if (defender.ignoreDamage || defender.untargetable) {
    return { hpDamage: 0, absorbed: 0, shieldBroken: false };
  }
  const mult = defender.isPlayer
    ? (defender._envIncomingMult ?? 1)
    : (defender._envDamageTakenMult ?? 1);
  let remaining = Math.max(0, Math.floor(amount * mult));
  let absorbed = 0;
  let shieldBroken = false;

  if ((defender.shield || 0) > 0 && remaining > 0) {
    absorbed = Math.min(defender.shield, remaining);
    defender.shield -= absorbed;
    remaining -= absorbed;
    shieldBroken = defender.shield <= 0;
  }
  if (remaining > 0) defender.currentHp = Math.max(0, defender.currentHp - remaining);

  return { hpDamage: remaining, absorbed, shieldBroken };
}
