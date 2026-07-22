/**
 * 编队 Boss 挑战（每日 / 周本 / 等级）
 */

import {
  getDailyResetStart,
  getWeeklyResetStart,
  now,
} from '../utils/time.js';
import {
  DAILY_BOSS_POOL,
  WEEKLY_BOSS_POOL,
  LEVEL_BOSSES,
} from '../config/boss.config.js';
import { ResourceService } from './ResourceService.js';
import { calcLevelFromExpForPet } from '../core/experience.js';
import { startTeamBossBattle, runTeamBattle } from './TeamBattleService.js';
import { settleTeamBossBattle } from './TeamBattleSettlement.js';
import { snapshotParticipation } from './teamBattleCarry.js';
import { t } from '../i18n/index.js';

const DAILY_RESET_HOUR = 4;
const WEEKLY_RESET_WEEKDAY = 1;
const WEEKLY_RESET_HOUR = 4;

function pickStableBoss(pool, seed) {
  let hash = 0;
  for (const char of seed) {
    hash = ((hash * 31) + char.charCodeAt(0)) >>> 0;
  }
  return pool[hash % pool.length];
}

function getDailyBoss(bossRecord, ts = now()) {
  const rec = bossRecord.dailyBoss;
  const currentPeriodStart = getDailyResetStart(ts, DAILY_RESET_HOUR);
  if (rec.periodStart === currentPeriodStart && rec.currentBossId) {
    return DAILY_BOSS_POOL.find(b => b.id === rec.currentBossId) || pickStableBoss(DAILY_BOSS_POOL, `daily:${currentPeriodStart}`);
  }
  return pickStableBoss(DAILY_BOSS_POOL, `daily:${currentPeriodStart}`);
}

function getWeeklyBoss(bossRecord, ts = now()) {
  const rec = bossRecord.weeklyBoss;
  const currentPeriodStart = getWeeklyResetStart(ts, WEEKLY_RESET_WEEKDAY, WEEKLY_RESET_HOUR);
  if (rec.periodStart === currentPeriodStart && rec.currentBossId) {
    return WEEKLY_BOSS_POOL.find(b => b.id === rec.currentBossId) || pickStableBoss(WEEKLY_BOSS_POOL, `weekly:${currentPeriodStart}`);
  }
  return pickStableBoss(WEEKLY_BOSS_POOL, `weekly:${currentPeriodStart}`);
}

export async function challengeDailyBossTeam(teamPets, resources, bossRecord, onTurn = null, inventory = null, allPets = null) {
  const currentTime = now();
  const boss = getDailyBoss(bossRecord, currentTime);
  const refLevel = Math.max(...teamPets.map(p => calcLevelFromExpForPet(p).level), 1);

  const startResult = startTeamBossBattle(teamPets, resources, boss, refLevel, {
    inventory, allPets, teamBondPets: teamPets,
  });
  if (!startResult.success) return { success: false, message: startResult.message };

  if (startResult.startLogs.length > 0 && onTurn) await onTurn(startResult.startLogs);
  const battleResult = await runTeamBattle(
    startResult.playerCombatants,
    startResult.enemyFrontline,
    startResult.enemyReserve,
    onTurn,
    { battleCtx: startResult.battleCtx, teamPets },
  );
  const settlement = settleTeamBossBattle(teamPets, resources, boss, battleResult.winner, {
    inventory, allPets, teamBondPets: teamPets,
    participation: snapshotParticipation(battleResult.playerCombatants),
  });

  const updatedBossRecord = battleResult.winner === 'player'
    ? {
        ...bossRecord,
        dailyBoss: {
          lastChallengeTime: currentTime,
          currentBossId: boss.id,
          periodStart: getDailyResetStart(currentTime, DAILY_RESET_HOUR),
        },
      }
    : bossRecord;

  return { success: true, boss, enemy: startResult.enemy, battleResult, settlement, updatedBossRecord };
}

export async function challengeWeeklyBossTeam(teamPets, resources, bossRecord, onTurn = null, inventory = null, allPets = null) {
  const currentTime = now();
  const boss = getWeeklyBoss(bossRecord, currentTime);
  const refLevel = Math.max(...teamPets.map(p => calcLevelFromExpForPet(p).level), 1);

  const startResult = startTeamBossBattle(teamPets, resources, boss, refLevel, {
    inventory, allPets, teamBondPets: teamPets,
  });
  if (!startResult.success) return { success: false, message: startResult.message };

  if (startResult.startLogs.length > 0 && onTurn) await onTurn(startResult.startLogs);
  const battleResult = await runTeamBattle(
    startResult.playerCombatants,
    startResult.enemyFrontline,
    startResult.enemyReserve,
    onTurn,
    { battleCtx: startResult.battleCtx, teamPets },
  );
  const settlement = settleTeamBossBattle(teamPets, resources, boss, battleResult.winner, {
    inventory, allPets, teamBondPets: teamPets,
    participation: snapshotParticipation(battleResult.playerCombatants),
  });

  const updatedBossRecord = battleResult.winner === 'player'
    ? {
        ...bossRecord,
        weeklyBoss: {
          lastChallengeTime: currentTime,
          currentBossId: boss.id,
          periodStart: getWeeklyResetStart(currentTime, WEEKLY_RESET_WEEKDAY, WEEKLY_RESET_HOUR),
        },
      }
    : bossRecord;

  return { success: true, boss, enemy: startResult.enemy, battleResult, settlement, updatedBossRecord };
}

export async function challengeLevelBossTeam(teamPets, resources, bossRecord, bossId, onTurn = null, inventory = null, allPets = null) {
  const boss = LEVEL_BOSSES.find(b => b.id === bossId);
  if (!boss) return { success: false, message: t('svc.boss.notFound') };

  const refLevel = Math.max(...teamPets.map(p => calcLevelFromExpForPet(p).level), 1);
  if (refLevel < boss.requiredLevel) {
    return { success: false, message: t('svc.boss.levelRequired', { level: boss.requiredLevel }) };
  }

  const tokenCost = boss.tokenCost || 1;
  if (!ResourceService.hasEnough(resources, { bossTokens: tokenCost })) {
    return { success: false, message: t('svc.boss.tokenInsufficient', { cost: tokenCost }) };
  }

  const resourcesAfterToken = ResourceService.deduct(resources, { bossTokens: tokenCost });
  const startResult = startTeamBossBattle(teamPets, resourcesAfterToken, boss, refLevel, {
    inventory, allPets, teamBondPets: teamPets,
  });
  if (!startResult.success) return { success: false, message: startResult.message };

  if (startResult.startLogs.length > 0 && onTurn) await onTurn(startResult.startLogs);
  const battleResult = await runTeamBattle(
    startResult.playerCombatants,
    startResult.enemyFrontline,
    startResult.enemyReserve,
    onTurn,
    { battleCtx: startResult.battleCtx, teamPets },
  );
  const settlement = settleTeamBossBattle(teamPets, resourcesAfterToken, boss, battleResult.winner, {
    inventory, allPets, teamBondPets: teamPets,
    isLevelBoss: true,
    participation: snapshotParticipation(battleResult.playerCombatants),
  });

  const updatedBossRecord = {
    ...bossRecord,
    levelBossClears: {
      ...bossRecord.levelBossClears,
      [bossId]: (bossRecord.levelBossClears[bossId] || 0) + (battleResult.winner === 'player' ? 1 : 0),
    },
  };

  return { success: true, boss, enemy: startResult.enemy, battleResult, settlement, updatedBossRecord };
}
