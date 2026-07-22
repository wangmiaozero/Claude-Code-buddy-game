/**
 * 聊天服务 — 规则库驱动的宠物对话系统
 * 子模块：chatDialogues（静态台词库）
 */

import { ELEMENT_NAMES } from '../config/elements.config.js';
import { PET_TEMPLATES } from '../config/pets.config.js';
import { getTimeOfDay, hoursBetween, now } from '../utils/time.js';
import { pickRandom, randInt } from '../utils/random.js';
import { addExpForPet, calcLevelFromExpForPet } from '../core/experience.js';
import { DIALOGUES } from './chatDialogues.js';
import { WARP_CHARACTER_DIALOGUES, isWarpCharacter } from './warpCharacterDialogues.js';

const SERIES_NAMES = {
  zodiac: '生肖',
  cute: '萌宠',
  warp_lane: '跃迁',
};

const WARP_MOOD_KEY = {
  excited: 'EXCITED',
  happy: 'HAPPY',
  calm: 'CALM',
  tired: 'TIRED',
  sad: 'SAD',
};

export class ChatService {
  /**
   * 生成宠物对话
   * @returns {{ message, expGained, intimacyGained, leveledUp, newLevel, updatedPet }}
   */
  static chat(pet, context = {}) {
    const message = ChatService.generateMessage(pet, context);
    const expGained = randInt(5, 15);
    const intimacyGained = randInt(1, 3);

    const { newTotalExp, leveledUp, newLevel } = addExpForPet(pet, expGained);

    const updatedPet = {
      ...pet,
      totalExp: newTotalExp,
      level: newLevel,
      intimacy: (pet.intimacy || 0) + intimacyGained,
      chatCount: (pet.chatCount || 0) + 1,
    };

    return { message, expGained, intimacyGained, leveledUp, newLevel, updatedPet };
  }

  static generateMessage(pet, context = {}) {
    const { lastBattleResult, isLongAbsence, consecutiveLogin, overTraining } = context;
    const timeOfDay = getTimeOfDay();
    const intimacy = pet.intimacy || 0;
    const isHighIntimacy = intimacy > 200;
    const level = pet.level || calcLevelFromExpForPet(pet).level;
    const template = PET_TEMPLATES[pet.speciesId];

    if (isWarpCharacter(pet, template)) {
      const warp = ChatService.generateWarpMessage(pet, context, {
        timeOfDay, isHighIntimacy, lastBattleResult, isLongAbsence, overTraining, consecutiveLogin,
      });
      if (warp) return warp;
    }

    if (isLongAbsence) return pickRandom(DIALOGUES.events.longAbsence);
    if (lastBattleResult === 'win') return pickRandom(DIALOGUES.events.afterBattleWin);
    if (lastBattleResult === 'lose') return pickRandom(DIALOGUES.events.afterBattleLose);
    if (overTraining) return pickRandom(DIALOGUES.events.overTraining);

    const messagePool = [...DIALOGUES.timeOfDay[timeOfDay]];

    if (consecutiveLogin && consecutiveLogin >= 7) {
      messagePool.push(...DIALOGUES.events.consecutiveLogin, ...DIALOGUES.events.consecutiveLogin);
    } else if (consecutiveLogin && consecutiveLogin >= 3) {
      messagePool.push(...DIALOGUES.events.consecutiveLogin);
    }

    const moodLines = DIALOGUES.mood[pet.mood];
    if (moodLines) messagePool.push(...moodLines);

    const personalityLines = DIALOGUES.personality[pet.personality];
    if (personalityLines) {
      const personalityPool = isHighIntimacy && personalityLines.highIntimacy
        ? [...personalityLines.normal, ...personalityLines.highIntimacy]
        : personalityLines.normal;
      messagePool.push(...personalityPool, ...personalityPool);
    }

    if (isHighIntimacy) {
      messagePool.push(...DIALOGUES.highIntimacy, ...DIALOGUES.highIntimacy);
    }

    const contextualPool = ChatService.buildContextualPool(pet, level, isHighIntimacy);
    if (contextualPool.length > 0) messagePool.push(...contextualPool, ...contextualPool);

    return pickRandom(messagePool);
  }

  static isLongAbsence(lastInteractAt) {
    return hoursBetween(lastInteractAt, now()) > 24;
  }

  /** HSR 限定角色专用消息池；返回 null 则回退通用宠物台词 */
  static generateWarpMessage(pet, _context, flags) {
    const bank = WARP_CHARACTER_DIALOGUES[pet.speciesId];
    if (!bank) return null;
    const { timeOfDay, isHighIntimacy, lastBattleResult, isLongAbsence, overTraining } = flags;

    if (isLongAbsence && bank.longAbsence?.length) return pickRandom(bank.longAbsence);
    if (lastBattleResult === 'win' && bank.battleWin?.length) return pickRandom(bank.battleWin);
    if (lastBattleResult === 'lose' && bank.battleLose?.length) return pickRandom(bank.battleLose);
    if (overTraining && bank.overTraining?.length) return pickRandom(bank.overTraining);

    const pool = [];
    const greet = bank.greeting?.[timeOfDay];
    if (greet?.length) pool.push(...greet, ...greet);
    const moodKey = WARP_MOOD_KEY[pet.mood] || pet.mood;
    const moodLines = bank.mood?.[moodKey];
    if (moodLines?.length) pool.push(...moodLines);
    if (bank.chat?.length) pool.push(...bank.chat);
    if (isHighIntimacy && bank.highIntimacy?.length) {
      pool.push(...bank.highIntimacy, ...bank.highIntimacy);
    }
    if (pool.length === 0) return null;
    return pickRandom(pool);
  }

  static buildContextualPool(pet, level, isHighIntimacy) {
    const template = PET_TEMPLATES[pet.speciesId];
    const seriesName = SERIES_NAMES[template?.series] || '伙伴';
    const elementName = ELEMENT_NAMES[pet.element] || '未知';
    const companionDays = pet.companionDays || 0;
    const battleCount = pet.battleCount || 0;
    const trainingCount = pet.trainingCount || 0;
    const chatCount = pet.chatCount || 0;
    const pool = [];

    const elementLines = DIALOGUES.element[pet.element];
    if (elementLines) pool.push(...elementLines);

    if (level >= 200) pool.push(...DIALOGUES.growth.peak);
    else if (level >= 100) pool.push(...DIALOGUES.growth.veteran);
    else if (level >= 30) pool.push(...DIALOGUES.growth.rising);
    else pool.push(...DIALOGUES.growth.early);

    if (companionDays >= 100) {
      pool.push(...DIALOGUES.companionship.bonded);
      pool.push(`我们已经一起走过 ${companionDays} 天了，这段日子我一直都记着。`);
    } else if (companionDays >= 30) {
      pool.push(...DIALOGUES.companionship.close);
      pool.push(`和你并肩已经 ${companionDays} 天了，我越来越习惯有你在身边。`);
    } else if (companionDays >= 7) {
      pool.push(...DIALOGUES.companionship.familiar);
      pool.push(`这一周里你一直陪着我，我已经慢慢跟上你的节奏了。`);
    } else {
      pool.push(...DIALOGUES.companionship.new);
    }

    if (template) {
      if (template.series === 'zodiac') {
        pool.push(`作为${seriesName}系的一员，我可不会在关键时候掉链子。`);
      } else if (template.series === 'cute') {
        pool.push(`别看我是${seriesName}系，真要上场时我也会认真到底。`);
      }
      pool.push(`${template.name} 这一族对 ${elementName} 之力很敏锐，我今天能感觉到状态不错。`);
    } else {
      pool.push(`我能感觉到体内的${elementName}之力正在慢慢稳定下来。`);
    }

    if (battleCount >= 200) {
      pool.push(`我们已经并肩打了 ${battleCount} 场，我越来越懂你出手前的节奏了。`);
      pool.push('实战打得越多，我越清楚什么时候该顶上去。');
    } else if (battleCount >= 50) {
      pool.push(`这阵子已经打了 ${battleCount} 场，我的手感越来越热了。`);
    }

    if (trainingCount >= 150) {
      pool.push(`训练做到 ${trainingCount} 次以后，我能感觉到基础变得很扎实。`);
      pool.push('训练场上流的汗没有白费，很多动作现在已经成本能了。');
    } else if (trainingCount >= 30) {
      pool.push(`最近训练次数已经到 ${trainingCount} 了，我想找个对手试试成果。`);
    }

    if (chatCount >= 120) {
      pool.push(`我们已经聊过 ${chatCount} 次了，你一开口我就知道你在想什么。`);
    } else if (chatCount >= 30) {
      pool.push(`聊了这么多次以后，我现在和你说话已经很自然了。`);
    }

    if (battleCount >= 20 && battleCount > trainingCount * 2) {
      pool.push('最近实战比较多，我现在更想在战斗里把感觉打出来。');
    }
    if (trainingCount >= 20 && trainingCount > battleCount * 2) {
      pool.push('这阵子训练积了不少感觉，我挺想赶紧去实战验证一下。');
    }
    if (isHighIntimacy && companionDays >= 30) {
      pool.push('现在的我已经不只是想跟着你，而是想真正陪你走很久。');
    }

    return pool;
  }
}
