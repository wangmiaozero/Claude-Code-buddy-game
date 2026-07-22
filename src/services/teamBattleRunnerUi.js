/**
 * 编队战斗 UI 文本拼装，避免 teamBattleRunner.js 继续膨胀
 */

import { ensureCombatantEnergy } from '../core/battleSpEnergy.js';
import { t } from '../i18n/index.js';

function formatSquad(units, battleCtx) {
  const living = units.filter(unit => unit.currentHp > 0);
  if (living.length === 0) return t('battle.squad.wiped');

  return living.map((unit) => {
    if (battleCtx) ensureCombatantEnergy(unit);
    const en = battleCtx
      ? t('battle.war.energy', { cur: unit.currentEnergy, max: unit.maxEnergy })
      : '';

    return t('battle.squad.unit', {
      name: unit.name,
      chp: unit.currentHp,
      mhp: unit.maxHp,
      cmp: unit.currentMp,
      mmp: unit.maxMp,
      en,
    });
  }).join('  /  ');
}

function formatOurSide(playerCombatants, playerSummons, battleCtx) {
  let state = formatSquad(playerCombatants, battleCtx);
  if (playerSummons?.length) {
    state += t('battle.allySummon', { s: formatSquad(playerSummons, battleCtx) });
  }
  return state;
}

function formatEnemySide(enemyFrontline, enemySummons, battleCtx) {
  let state = formatSquad(enemyFrontline, battleCtx);
  if (enemySummons?.length) {
    state += t('battle.enemySummon', { s: formatSquad(enemySummons, battleCtx) });
  }
  return state;
}

export function buildTeamBattleStateLines({
  playerCombatants,
  playerSummons,
  enemyFrontline,
  enemySummons,
  enemyReserveCount,
  battleCtx,
}) {
  if (!battleCtx) return [];

  return [
    t('battle.res.spLine', {
      pSp: battleCtx.playerSp,
      pMax: battleCtx.maxPlayerSp,
      eSp: battleCtx.enemySp,
      eMax: battleCtx.maxEnemySp,
    }),
    t('battle.ourState', {
      s: formatOurSide(playerCombatants, playerSummons, battleCtx),
    }),
    t('battle.enemyState', {
      s: `${formatEnemySide(enemyFrontline, enemySummons, battleCtx)}${enemyReserveCount > 0 ? t('battle.reserve', { n: enemyReserveCount }) : ''}`,
    }),
  ];
}
