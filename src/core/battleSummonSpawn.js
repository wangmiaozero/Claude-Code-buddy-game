/**
 * 战斗开场：忆灵 / 敌方增援（独立单位入时间轴）
 */

import { createSummonCombatant } from './battleSummon.js';
import { getCharacterTemplate } from '../config/characterTemplates.js';
import { t } from '../i18n/index.js';

export function spawnInitialSummons({ teamPets, playerCombatants, enemyFrontline, battleCtx }) {
  const logs = [];
  if (!battleCtx?.summonState) return logs;
  const { playerSummons, enemySummons } = battleCtx.summonState;

  (teamPets || []).forEach((pet, i) => {
    const owner = playerCombatants[i];
    if (!owner || !pet) return;
    if (pet.speciesId === 'warp_jingyuan' && !owner._summonLordSpawned) {
      const unit = createSummonCombatant(owner, pet, 'lightning_lord', true);
      owner._summonLordSpawned = true;
      playerSummons.push(unit);
      battleCtx.jingLord = { ownerCombatant: owner, segments: 3 };
      logs.push(t('battle.summon.lordEnter', { name: unit.name, spd: unit.spd }));
    }
    if (owner._summonEchoSpawned) return;
    const tpl = getCharacterTemplate(pet.characterTemplateId);
    const n = Number(pet.eidolon) || 0;
    const row2 = tpl.eidolon?.[2];
    if (row2?.spawnMemoryEcho && n >= 2) {
      const unit = createSummonCombatant(owner, pet, 'memory_echo', true);
      owner._summonEchoSpawned = true;
      playerSummons.push(unit);
      logs.push(t('battle.summon.echoEnter', { name: unit.name }));
    }
  });

  (enemyFrontline || []).forEach((enemy) => {
    if (enemy._summonDroneSpawned || enemy.currentHp <= 0) return;
    const tmpl = enemy.summonAllyTemplate;
    if (!tmpl) return;
    const unit = createSummonCombatant(enemy, null, tmpl, false);
    enemy._summonDroneSpawned = true;
    enemySummons.push(unit);
    logs.push(t('battle.summon.enemyEnter', { name: unit.name }));
  });

  return logs;
}
