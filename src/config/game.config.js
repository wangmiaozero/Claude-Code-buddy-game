/**
 * 游戏全局配置
 * 所有可调整的数值都集中在这里，方便平衡调整
 */

export const RARITY = {
  COMMON: 'common',
  RARE: 'rare',
  SR: 'sr',
  EPIC: 'epic',
  LEGENDARY: 'legendary',
  MYTHIC: 'mythic',
};

import { t } from '../i18n/index.js';

/** 稀有度显示名称（i18n） */
export function getRarityName(rarity) { return t(`rarity.${rarity}`); }
/** @deprecated 使用 t('rarity.xxx') 或 getRarityName() */
export const RARITY_NAMES = {
  common: '普通',
  rare: '稀有',
  sr: '超级稀有',
  epic: '史诗',
  legendary: '传说',
  mythic: '神话',
};

/** 初始抽取概率（百分比，总和=100） */
export const RARITY_RATES = {
  common: 65,
  rare: 22,
  sr: 9,
  epic: 3.5,
  legendary: 0.4,
  mythic: 0.1,
};

/** 抽取保底预留字段（v1 暂不启用） */
export const PITY_THRESHOLD = {
  rare: null,
  sr: null,
  epic: null,
  legendary: null,
  mythic: null,
};

/** 稀有度属性倍率 */
export const RARITY_MULTIPLIER = {
  common: 1.0,
  rare: 1.3,
  sr: 1.6,
  epic: 2.0,
  legendary: 2.8,
  mythic: 4.0,
};

/** 稀有度进化所需条件 */
export const EVOLUTION_REQUIREMENTS = {
  // common -> rare
  common: {
    level: 20,
    intimacy: 50,
    battleCount: 10,
    trainingCount: 5,
    chatCount: 0,
    companionDays: 0,
    loyalty: 0,
  },
  // rare -> sr
  rare: {
    level: 40,
    intimacy: 100,
    battleCount: 30,
    trainingCount: 20,
    chatCount: 10,
    companionDays: 3,
    loyalty: 0,
  },
  // sr -> epic
  sr: {
    level: 55,
    intimacy: 200,
    battleCount: 80,
    trainingCount: 60,
    chatCount: 30,
    companionDays: 10,
    loyalty: 50,
  },
  // epic -> legendary
  epic: {
    level: 68,
    intimacy: 400,
    battleCount: 200,
    trainingCount: 150,
    chatCount: 100,
    companionDays: 30,
    loyalty: 100,
  },
  // legendary -> mythic
  legendary: {
    level: 80,
    intimacy: 800,
    battleCount: 500,
    trainingCount: 400,
    chatCount: 300,
    companionDays: 100,
    loyalty: 200,
  },
};

/** 宠物/角色等级上限（星铁式 v1.0.47：Lv.1–80） */
export const MAX_LEVEL = 80;

/** 挂机收益上限（小时） */
export const OFFLINE_REWARD_CAP_HOURS = 8;

/** 每次喂食消耗食物数量 */
export const FEED_FOOD_COST = 1;

/** 每次训练消耗训练券数量 */
export const TRAIN_TICKET_COST = 1;

/** 每次战斗消耗体力 */
export const BATTLE_STAMINA_COST = 10;

/** 精英战斗消耗体力 */
export const ELITE_STAMINA_COST = 20;

/** Boss 战斗消耗体力 */
export const BOSS_STAMINA_COST = 30;

/** 体力上限（正常上限） */
export const MAX_STAMINA = 240;

/** 体力溢出上限（药剂 + 长期离线均适用，上限 2400） */
export const MAX_STAMINA_OVERFLOW = 2400;

/** 体力恢复速度（每小时恢复点数，24小时恢复240） */
export const STAMINA_REGEN_PER_HOUR = 10;

/** 每个体力药剂恢复的体力值 */
export const POTION_STAMINA_RESTORE = 10;

/** 心情状态 */
export const MOOD = {
  EXCITED: 'excited',
  HAPPY: 'happy',
  CALM: 'calm',
  TIRED: 'tired',
  SAD: 'sad',
};

/** 心情显示名称（i18n） */
export function getMoodName(mood) { return t(`mood.${mood}`); }
/** @deprecated 使用 t('mood.xxx') 或 getMoodName() */
export const MOOD_NAMES = {
  excited: '兴奋',
  happy: '开心',
  calm: '平静',
  tired: '疲惫',
  sad: '沮丧',
};

/** 心情对战斗/训练的影响系数 */
export const MOOD_MULTIPLIER = {
  excited: 1.2,
  happy: 1.1,
  calm: 1.0,
  tired: 0.85,
  sad: 0.8,
};

/** 宠物性格列表 */
export const PERSONALITIES = [
  'clingy',    // 粘人
  'aloof',     // 高冷
  'lively',    // 活泼
  'tsundere',  // 傲娇
  'calm',      // 沉稳
  'greedy',    // 贪吃
  'brave',     // 勇敢
  'timid',     // 胆小
];

/** 性格显示名称（i18n） */
export function getPersonalityName(p) { return t(`personality.${p}`); }
/** @deprecated 使用 t('personality.xxx') 或 getPersonalityName() */
export const PERSONALITY_NAMES = {
  clingy: '粘人',
  aloof: '高冷',
  lively: '活泼',
  tsundere: '傲娇',
  calm: '沉稳',
  greedy: '贪吃',
  brave: '勇敢',
  timid: '胆小',
};

/** 初始资源 */
export const INITIAL_RESOURCES = {
  gold: 200,
  food: 20,
  trainingTickets: 15,
  stamina: 240,
  crystals: 5,
  // 新增资源类型
  evolutionStones: 0,    // 进化材料
  skillBooks: 0,         // 技能书
  mythicFragments: 0,    // 神话碎片
  bossTokens: 0,         // Boss 徽记
  chests: 0,             // 宝箱
  potions: 0,            // 恢复药剂
  lightConeCores: 0,     // 光锥核心
  relicDust: 0,          // 遗器尘埃（分解遗器获得，用于强化消耗）
  divineSigils: 0,       // 神兽印记（神兽契约资源）
  starRailPass: 0,       // 星轨通票（常驻/新手跃迁）
  starRailSpecialPass: 0, // 星轨专票（限定跃迁）
  travelerGuides: 0,      // 漫游指南（开拓者经验书）
  characterMaterials: 0, // 凝缩以太（角色/宠物经验材料）
};

/** 每日签到奖励（按连续天数，循环取模） */
export const DAILY_CHECKIN_REWARDS = [
  { gold: 50, food: 3, trainingTickets: 1 },
  { gold: 60, food: 3, trainingTickets: 1 },
  { gold: 70, food: 4, trainingTickets: 2 },
  { gold: 80, food: 4, trainingTickets: 1 },
  { gold: 100, food: 5, trainingTickets: 2 },
  { gold: 120, food: 5, trainingTickets: 2 },
  { gold: 200, food: 6, trainingTickets: 3, crystals: 1 }, // 第7天
];

/** 每日任务战斗目标次数 */
export const DAILY_BATTLE_TARGET = 3;

/** Boss 挑战冷却（毫秒） */
export const DAILY_BOSS_COOLDOWN_MS = 24 * 60 * 60 * 1000;   // 24小时
export const WEEKLY_BOSS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7天

/** 连战奖励加成（每连胜一场额外奖励倍率增量） */
export const CHAIN_BONUS_PER_WIN = 0.05; // 每连胜+5%，最高+50%
export const CHAIN_BONUS_MAX = 0.5;

/**
 * 遗器强化消耗（每次升3级的消耗）
 * 消耗 = 遗器尘埃 + 金币，按星级和目标等级递增
 */
export const ENHANCE_COST = {
  // [relicDust, gold] per 3-level step
  3: [4,  200],   // 3星遗器
  4: [8,  400],   // 4星遗器
  5: [15, 800],   // 5星遗器
};

/**
 * 遗器分解返还（按星级和强化等级）
 * 返还 relicDust + gold
 */
export const DECOMPOSE_RETURN = {
  3: { dustBase: 2,  dustPerLevel: 1, goldBase: 50,  goldPerLevel: 20  },
  4: { dustBase: 4,  dustPerLevel: 2, goldBase: 100, goldPerLevel: 50  },
  5: { dustBase: 8,  dustPerLevel: 3, goldBase: 200, goldPerLevel: 100 },
};

/** 亲密度等级阈值（i18n） */
const INTIMACY_KEYS = ['stranger', 'acquaintance', 'friend', 'closeFriend', 'bestFriend', 'soulmate', 'destined'];
export const INTIMACY_LEVELS = [
  { min: 0, max: 20, key: 'stranger', get label() { return t('intimacy.stranger'); } },
  { min: 21, max: 50, key: 'acquaintance', get label() { return t('intimacy.acquaintance'); } },
  { min: 51, max: 100, key: 'friend', get label() { return t('intimacy.friend'); } },
  { min: 101, max: 200, key: 'closeFriend', get label() { return t('intimacy.closeFriend'); } },
  { min: 201, max: 400, key: 'bestFriend', get label() { return t('intimacy.bestFriend'); } },
  { min: 401, max: 800, key: 'soulmate', get label() { return t('intimacy.soulmate'); } },
  { min: 801, max: Infinity, key: 'destined', get label() { return t('intimacy.destined'); } },
];
