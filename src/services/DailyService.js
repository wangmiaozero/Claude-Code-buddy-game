/**
 * 每日任务与签到服务
 */

import { DAILY_CHECKIN_REWARDS, DAILY_BATTLE_TARGET } from '../config/game.config.js';
import { todayStr, isConsecutiveDay } from '../utils/time.js';
import { createDailyData } from '../models/SaveData.js';
import { t } from '../i18n/index.js';

export class DailyService {
  /**
   * 检查并重置每日数据（每天首次登录时调用）
   * @returns {{ isNewDay, updatedDaily, updatedPlayer }}
   */
  static checkNewDay(saveData) {
    const today = todayStr();
    const daily = saveData.daily;
    const player = saveData.player;

    if (daily.date === today) {
      return { isNewDay: false, updatedDaily: daily, updatedPlayer: player };
    }

    // 新的一天
    const updatedDaily = createDailyData(today);

    // 更新连续登录天数
    const isConsecutive = isConsecutiveDay(player.lastLoginDate, today);
    const consecutiveLoginDays = isConsecutive
      ? (player.consecutiveLoginDays || 0) + 1
      : 1;

    const updatedPlayer = {
      ...player,
      lastLoginDate: today,
      consecutiveLoginDays,
      totalLoginDays: (player.totalLoginDays || 0) + 1,
    };

    return { isNewDay: true, updatedDaily, updatedPlayer };
  }

  /**
   * 执行签到
   * @returns {{ success, reward, consecutiveDays }}
   */
  static checkIn(daily, player) {
    if (daily.checkedIn) {
      return { success: false, message: t('svc.daily.alreadyCheckedIn') };
    }

    const days = player.consecutiveLoginDays || 1;
    const rewardIdx = (days - 1) % DAILY_CHECKIN_REWARDS.length;
    const reward = DAILY_CHECKIN_REWARDS[rewardIdx];

    const updatedDaily = { ...daily, checkedIn: true };

    return {
      success: true,
      reward,
      consecutiveDays: days,
      updatedDaily,
      message: t('svc.daily.checkInSuccess', { days }),
    };
  }

  /**
   * 标记每日首次行为
   */
  static markFirstAction(daily, action) {
    // action: 'firstChat' | 'firstFeed' | 'firstTrain'
    if (daily[action]) return { alreadyDone: true, updatedDaily: daily, reward: null };

    const rewards = {
      firstChat: { gold: 20, message: t('svc.daily.firstChat') },
      firstFeed: { gold: 15, food: 1, message: t('svc.daily.firstFeed') },
      firstTrain: { gold: 25, trainingTickets: 1, message: t('svc.daily.firstTrain') },
    };

    const { message, ...reward } = rewards[action];
    const updatedDaily = { ...daily, [action]: true };

    return { alreadyDone: false, updatedDaily, reward, message };
  }

  /**
   * 记录战斗次数，检查是否完成每日战斗任务
   */
  static recordBattle(daily) {
    const newCount = (daily.battleCount || 0) + 1;
    const completed = newCount >= DAILY_BATTLE_TARGET && !daily.battleRewardClaimed;
    const updatedDaily = { ...daily, battleCount: newCount };

    return { updatedDaily, taskCompleted: completed };
  }

  /**
   * 领取每日战斗任务奖励
   */
  static claimBattleReward(daily) {
    if (daily.battleCount < DAILY_BATTLE_TARGET) {
      return { success: false, message: t('svc.daily.battleNotDone', { progress: `${daily.battleCount}/${DAILY_BATTLE_TARGET}` }) };
    }
    if (daily.battleRewardClaimed) {
      return { success: false, message: t('svc.daily.battleClaimed') };
    }

    const reward = { gold: 100, trainingTickets: 2, exp: 50 };
    const updatedDaily = { ...daily, battleRewardClaimed: true };

    return { success: true, reward, updatedDaily };
  }

  /**
   * 获取每日任务状态摘要
   */
  static getSummary(daily, player) {
    return {
      date: daily.date,
      checkedIn: daily.checkedIn,
      consecutiveDays: player.consecutiveLoginDays || 1,
      firstChat: daily.firstChat,
      firstFeed: daily.firstFeed,
      firstTrain: daily.firstTrain,
      battleProgress: `${daily.battleCount || 0}/${DAILY_BATTLE_TARGET}`,
      battleRewardClaimed: daily.battleRewardClaimed,
    };
  }
}
