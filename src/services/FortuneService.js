/**
 * 祈福服务 — 每日 4:00 重置，当天首次随机，结果写入存档
 */

import { getDailyResetStart } from '../utils/time.js';
import { pickRandom, pickRandomN, weightedRandom } from '../utils/random.js';
import {
  FORTUNE_LEVELS,
  SUITABLE_POOL,
  UNSUITABLE_POOL,
  PET_TIPS,
  DEV_TIPS,
  LUCKY_COLORS,
} from '../config/fortune.config.js';

/** 获取当前祈福周期 key（4:00 重置） */
function getPeriodKey() {
  return String(getDailyResetStart(Date.now(), 4));
}

/** 生成一次祈福结果 */
function generateResult() {
  const level = weightedRandom(
    FORTUNE_LEVELS.map(f => f.id),
    FORTUNE_LEVELS.map(f => f.weight)
  );
  const levelLabel = FORTUNE_LEVELS.find(f => f.id === level)?.label ?? '吉';

  return {
    level,
    levelLabel,
    suitable: pickRandomN(SUITABLE_POOL, 3),
    unsuitable: pickRandomN(UNSUITABLE_POOL, 2),
    petTip: pickRandom(PET_TIPS),
    devTip: pickRandom(DEV_TIPS),
    luckyNumber: Math.floor(Math.random() * 99) + 1,
    luckyColor: pickRandom(LUCKY_COLORS),
  };
}

export class FortuneService {
  /**
   * 获取当日祈福状态。
   * - 若当前周期已祈福，直接返回已有结果。
   * - 若是新周期，生成新结果并写入 saveData。
   *
   * @param {object} saveData
   * @returns {{ saveData: object, result: object, isNew: boolean }}
   */
  static draw(saveData) {
    const periodKey = getPeriodKey();
    const status = saveData.fortuneStatus;

    if (status?.periodKey === periodKey && status?.drawn) {
      return { saveData, result: status.result, isNew: false };
    }

    const result = generateResult();
    const updatedSaveData = {
      ...saveData,
      fortuneStatus: {
        periodKey,
        drawn: true,
        result,
      },
    };

    return { saveData: updatedSaveData, result, isNew: true };
  }

  /** 判断当前周期是否已祈福 */
  static hasDrawn(saveData) {
    const periodKey = getPeriodKey();
    return saveData.fortuneStatus?.periodKey === periodKey && saveData.fortuneStatus?.drawn === true;
  }
}
