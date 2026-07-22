/**
 * 敌方 AI 选招（从 battleSkill 拆出，控制 battleSkill.js 行数）
 */

import {
  hasActivePositiveBuff,
  hasActiveDebuff,
  pickHighestImpactSkill,
} from './battleModifiers.js';
import { pickBossRotationSkill } from './battleBoss.js';
import { getAvailableSkills } from './battleSkill.js';

export function aiChooseSkill(enemy, player, battleCtx = null) {
  const available = getAvailableSkills(enemy, battleCtx);
  if (available.length === 0) return 'basic_attack';

  const bossRotationSkill = pickBossRotationSkill(enemy, available);
  if (bossRotationSkill) return bossRotationSkill;

  if (enemy.battlePath === 'nihility') {
    const dotSkill = available.find(s => s.effect?.burnChance || s.effect?.detonateDots || s.effect?.bleedChance);
    if (dotSkill && Math.random() < 0.42) return dotSkill.id;
  }
  if (enemy.battlePath === 'hunt') {
    const bigHit = available.filter(s => s.type === 'active' && (s.damageMult || 0) >= 1.5);
    if (bigHit.length && Math.random() < 0.35) return pickHighestImpactSkill(bigHit).id;
  }

  const heal = available.find(s => s.type === 'heal');
  if (heal && enemy.currentHp / enemy.maxHp < 0.4) return heal.id;

  const buff = available.find(s => s.type === 'buff');
  if (buff && enemy.turnsTaken < 1 && !hasActivePositiveBuff(enemy)) return buff.id;

  const debuff = available.find(s => s.type === 'debuff');
  if (debuff && player.currentHp / player.maxHp > 0.45 && !hasActiveDebuff(player)) return debuff.id;

  const ult = available.find(s => s.type === 'ultimate');
  if (ult && (enemy.turnsTaken >= 2 || player.currentHp / player.maxHp < 0.55)) return ult.id;

  const actives = available.filter(s => s.type === 'active');
  if (actives.length > 0) return pickHighestImpactSkill(actives).id;

  return pickHighestImpactSkill(available).id;
}
