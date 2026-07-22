/**
 * 终局三玩法：混沌回忆 / 虚构叙事 / 末日幻影（独立胜负与计分）
 *
 * 经济边界（有意简化，与常规副本掉落表未完全统一）：
 * - 体力在 runEndgameMode 入口扣一次；单场 settle 使用 staminaCostOverride:0
 * - 混沌/幻影星数金币为线性加成；虚构清场与「仅积分胜」金币分档（见 modesCatalog.scoreWinGoldMult）
 */

import { randInt, pickRandom } from '../utils/random.js';
import { getEnemiesForLevel, getEliteEnemiesForLevel } from '../config/enemies.config.js';
import { ENDGAME_MODES, resolveModeEnvironment } from '../config/endgame/modesCatalog.js';
import { startTeamBattle, runTeamBattle, startTeamBossBattle } from './TeamBattleService.js';
import { settleTeamBattle } from './TeamBattleSettlement.js';
import { settleTeamBossBattle } from './TeamBattleSettlement.js';
import { snapshotParticipation, snapshotTeamCarry } from './teamBattleCarry.js';
import { DAILY_BOSS_POOL } from '../config/boss.config.js';
import { ResourceService } from './ResourceService.js';
import { validateEndgameSquad } from './endgameSquad.js';
import { calcLevelFromExpForPet } from '../core/experience.js';

function refLevel(teamPets) {
  const lv = teamPets.map(p => calcLevelFromExpForPet(p).level);
  return Math.max(...lv, 1);
}

function makeEnemy(template, level, idx) {
  const [minLv, maxLv] = template.levelRange;
  const enemyLevel = Math.min(maxLv, Math.max(minLv, level + randInt(-2, 5)));
  return { ...template, id: `${template.id}_eg_${idx}_${Date.now()}`, level: enemyLevel, rarity: 'common' };
}

function pickEnemyPool(level, elite) {
  const pool = elite ? getEliteEnemiesForLevel(level) : getEnemiesForLevel(level, false);
  return pool?.length ? pool : getEnemiesForLevel(level, false);
}

/**
 * @returns {{ ok: boolean, message?: string, report?: object, resources?: object }}
 */
export async function runEndgameMode(modeId, saveData, teamPets, renderTurn) {
  const mode = ENDGAME_MODES[modeId];
  if (!mode) return { ok: false, message: '未知终局玩法' };
  const { env } = resolveModeEnvironment(modeId);
  const squad = validateEndgameSquad(teamPets, env);
  if (!squad.ok) return { ok: false, message: squad.message };

  if (!ResourceService.hasEnough(saveData.player.resources, { stamina: mode.staminaCost })) {
    return { ok: false, message: `体力不足（需要 ${mode.staminaCost}）` };
  }

  let resources = ResourceService.deduct(saveData.player.resources, { stamina: mode.staminaCost });
  const level = refLevel(teamPets);
  const optsBase = {
    inventory: saveData.inventory,
    allPets: saveData.pets,
    teamBondPets: teamPets,
    skipStaminaCheck: true,
    environment: env,
  };

  if (modeId === 'chaos') {
    return runChaos(mode, teamPets, resources, level, optsBase, renderTurn, saveData.pets);
  }
  if (modeId === 'fiction') {
    return runFiction(mode, teamPets, resources, level, optsBase, renderTurn, saveData.pets);
  }
  if (modeId === 'apocalypse') {
    return runApocalypse(mode, teamPets, resources, level, optsBase, saveData.player, renderTurn, saveData.pets);
  }
  return { ok: false, message: '未实现' };
}

async function runChaos(mode, teamPets, resources, level, optsBase, renderTurn, allPets) {
  let carry = null;
  let totalTurns = 0;
  let allNodesCleared = true;
  let lastBattle = null;
  let rollingPets = allPets;

  for (let node = 0; node < mode.nodes; node++) {
    const pool = pickEnemyPool(level, node >= 1);
    const count = 3 + node;
    const enemies = [];
    for (let i = 0; i < count; i++) enemies.push(makeEnemy(pickRandom(pool), level, node * 10 + i));
    const start = startTeamBattle(teamPets, resources, 'wild', {
      ...optsBase,
      enemies,
      carryState: carry,
      chainRound: node + 1,
    });
    if (!start.success) return { ok: false, message: start.message };

    if (start.startLogs?.length) await renderTurn(start.startLogs);
    const battleResult = await runTeamBattle(
      start.playerCombatants,
      start.enemyFrontline,
      start.enemyReserve,
      renderTurn,
      { battleCtx: start.battleCtx, teamPets },
    );
    totalTurns += battleResult.turns || 0;
    lastBattle = battleResult;

    const settlement = settleTeamBattle(teamPets, resources, start.enemies, battleResult.winner, 'wild', {
      ...optsBase,
      allPets: rollingPets,
      participation: snapshotParticipation(battleResult.playerCombatants),
      staminaCostOverride: 0,
    });
    resources = settlement.newResources;
    rollingPets = settlement.updatedPets;

    if (battleResult.winner !== 'player') {
      allNodesCleared = false;
      break;
    }
    carry = snapshotTeamCarry(battleResult.playerCombatants);
  }

  const allAlive = lastBattle && teamPets.every(p => {
    const u = lastBattle.playerCombatants.find(c => c.entityId === p.id);
    return u && u.currentHp > 0;
  });
  const stars = allNodesCleared
    ? 1
      + (totalTurns <= mode.starTurnLimit * mode.nodes ? 1 : 0)
      + (allAlive ? 1 : 0)
    : 0;
  const goldBonus = stars * mode.rewardGoldPerStar;

  const report = {
    mode: 'chaos',
    cleared: allNodesCleared,
    stars,
    totalTurns,
    goldBonus,
    label: '混沌回忆',
  };

  return {
    ok: true,
    resources,
    report,
    newResources: ResourceService.add(resources, { gold: goldBonus }),
    updatedPets: rollingPets,
  };
}

async function runFiction(mode, teamPets, resources, level, optsBase, renderTurn, allPets) {
  const pool = pickEnemyPool(level, false);
  const enemies = [];
  for (let i = 0; i < 24; i++) enemies.push(makeEnemy(pickRandom(pool), level, i));

  const start = startTeamBattle(teamPets, resources, 'elite', {
    ...optsBase,
    enemies,
    trackFictionDamage: true,
  });
  if (!start.success) return { ok: false, message: start.message };

  if (start.startLogs?.length) await renderTurn(start.startLogs);
  const battleResult = await runTeamBattle(
    start.playerCombatants,
    start.enemyFrontline,
    start.enemyReserve,
    renderTurn,
    { battleCtx: start.battleCtx, teamPets },
  );

  const dmg = start.battleCtx.fictionDamageTotal || 0;
  const cleared = battleResult.winner === 'player';
  const scoreWin = dmg >= mode.winDamageThreshold;
  const win = cleared || scoreWin;
  const winReason = cleared && scoreWin ? 'both' : cleared ? 'cleared' : scoreWin ? 'score' : 'none';

  const settlement = settleTeamBattle(teamPets, resources, start.enemies, win ? 'player' : battleResult.winner, 'elite', {
    ...optsBase,
    allPets,
    participation: snapshotParticipation(battleResult.playerCombatants),
    staminaCostOverride: 0,
  });
  resources = settlement.newResources;

  let bonusGold = 0;
  if (cleared) {
    bonusGold = mode.rewardGoldOnClear;
  } else if (scoreWin) {
    bonusGold = Math.floor(mode.rewardGoldOnClear * (mode.scoreWinGoldMult ?? 0.45));
  }

  const report = {
    mode: 'fiction',
    win,
    winReason,
    fictionDamage: dmg,
    threshold: mode.winDamageThreshold,
    cleared,
    scoreWin,
    goldAwarded: bonusGold,
    label: '虚构叙事',
  };

  return {
    ok: true,
    resources: ResourceService.add(resources, { gold: bonusGold }),
    report,
    updatedPets: settlement.updatedPets,
  };
}

async function runApocalypse(mode, teamPets, resources, level, optsBase, player, renderTurn, allPets) {
  const boss = DAILY_BOSS_POOL.find(b => b.element === 'thunder') || DAILY_BOSS_POOL[3];
  const start = startTeamBossBattle(teamPets, resources, boss, player.playerLevel || 1, {
    ...optsBase,
    skipStaminaCheck: true,
  });
  if (!start.success) return { ok: false, message: start.message };

  if (start.startLogs?.length) await renderTurn(start.startLogs);
  const battleResult = await runTeamBattle(
    start.playerCombatants,
    start.enemyFrontline,
    start.enemyReserve,
    renderTurn,
    { battleCtx: start.battleCtx, teamPets },
  );

  const win = battleResult.winner === 'player';
  const stars = win
    ? (battleResult.turns <= mode.turnLimit3Star ? 3 : 1)
    : 0;

  const settlement = settleTeamBossBattle(teamPets, resources, boss, battleResult.winner, {
    ...optsBase,
    allPets,
    participation: snapshotParticipation(battleResult.playerCombatants),
    staminaCostOverride: 0,
  });
  const goldBonus = stars * mode.rewardGoldPerStar;
  const report = {
    mode: 'apocalypse',
    win,
    stars,
    turns: battleResult.turns,
    label: '末日幻影',
  };

  return {
    ok: true,
    resources: settlement.newResources,
    report,
    newResources: ResourceService.add(settlement.newResources, { gold: goldBonus }),
    settlement,
    updatedPets: settlement.updatedPets,
  };
}
