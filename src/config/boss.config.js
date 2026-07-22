/**
 * Boss 配置
 * 包含每日Boss、周本Boss、等级Boss
 */

import { WARP_HSR_BOSS_POOL } from './bosses/warpHsr.js';

/**
 * 每日 Boss（每24小时刷新一次，随机从池中选取）
 */
export const DAILY_BOSS_POOL = [
  {
    id: 'daily_flame_tyrant',
    name: '烈焰暴君',
    element: 'fire',
    levelScale: 1.2,
    baseStats: { hp: 500, atk: 180, def: 130, spd: 100, crit: 18, critDmg: 175 },
    skills: ['basic_attack', 'inferno', 'dragon_breath', 'hellfire_storm', 'boss_rage', 'terror_roar'],
    expReward: [300, 500],
    goldReward: [150, 280],
    dropTable: { food: [3, 6], trainingTickets: [2, 4], crystals: [1, 3], evolutionStones: [1, 2], bossTokens: [4, 7] },
    description: '每日降临的烈焰暴君，火焰之力炽烈无比',
  },
  {
    id: 'daily_tide_sovereign',
    name: '潮汐君主',
    element: 'water',
    levelScale: 1.2,
    baseStats: { hp: 550, atk: 160, def: 150, spd: 95, crit: 14, critDmg: 165 },
    skills: ['basic_attack', 'tidal_wave', 'absolute_zero', 'iron_defense', 'boss_rage', 'venom_bite'],
    expReward: [300, 500],
    goldReward: [150, 280],
    dropTable: { food: [4, 7], trainingTickets: [2, 3], crystals: [1, 3], potions: [1, 2], bossTokens: [4, 7] },
    description: '掌控潮汐的君主，防御与攻击兼备',
  },
  {
    id: 'daily_storm_herald',
    name: '风暴先驱',
    element: 'wind',
    levelScale: 1.2,
    baseStats: { hp: 460, atk: 190, def: 110, spd: 160, crit: 24, critDmg: 190 },
    skills: ['basic_attack', 'phoenix_flame', 'quick_step', 'earth_shatter', 'boss_rage', 'terror_roar'],
    expReward: [300, 500],
    goldReward: [150, 280],
    dropTable: { food: [3, 5], trainingTickets: [3, 5], skillBooks: [0, 1], bossTokens: [4, 7] },
    description: '驾驭风暴的先驱，速度与暴击令人胆寒',
  },
  {
    id: 'daily_thunder_emperor',
    name: '雷霆皇帝',
    element: 'thunder',
    levelScale: 1.2,
    baseStats: { hp: 480, atk: 185, def: 120, spd: 140, crit: 22, critDmg: 185 },
    skills: ['basic_attack', 'thunder_bolt', 'monkey_king_staff', 'earth_shatter', 'boss_rage', 'time_stop'],
    expReward: [300, 500],
    goldReward: [150, 280],
    dropTable: { trainingTickets: [3, 6], crystals: [2, 3], evolutionStones: [1, 2], bossTokens: [4, 7] },
    description: '雷霆之力的皇帝，眩晕与重击令敌人无法招架',
  },
  {
    id: 'daily_shadow_lord',
    name: '暗影领主',
    element: 'dark',
    levelScale: 1.2,
    baseStats: { hp: 490, atk: 195, def: 125, spd: 130, crit: 26, critDmg: 195 },
    skills: ['basic_attack', 'shadow_annihilation', 'void_collapse', 'soul_drain', 'boss_rage', 'terror_roar'],
    expReward: [300, 500],
    goldReward: [150, 280],
    dropTable: { crystals: [2, 4], mythicFragments: [0, 1], skillBooks: [0, 1], bossTokens: [4, 7] },
    description: '统治暗影界的领主，削弱与湮灭令人绝望',
  },
  {
    id: 'daily_holy_guardian',
    name: '圣光守护神',
    element: 'light',
    levelScale: 1.2,
    baseStats: { hp: 520, atk: 170, def: 145, spd: 110, crit: 16, critDmg: 170 },
    skills: ['basic_attack', 'divine_judgment', 'jade_rabbit_blessing', 'iron_defense', 'boss_rage', 'time_stop'],
    expReward: [300, 500],
    goldReward: [150, 280],
    dropTable: { food: [5, 8], potions: [2, 3], crystals: [1, 2], bossTokens: [4, 7] },
    description: '守护圣光的神明，治愈与裁决并存',
  },
];

/**
 * 周本 Boss（每7天刷新，奖励丰厚）
 */
export const WEEKLY_BOSS_POOL = [
  {
    id: 'weekly_dragon_god',
    name: '龙神',
    element: 'fire',
    levelScale: 1.5,
    baseStats: { hp: 1200, atk: 350, def: 250, spd: 150, crit: 25, critDmg: 210 },
    skills: ['basic_attack', 'inferno', 'hellfire_storm', 'boss_rage', 'time_stop', 'terror_roar'],
    expReward: [1500, 2500],
    goldReward: [600, 1100],
    dropTable: { food: [10, 20], trainingTickets: [8, 15], crystals: [5, 10], evolutionStones: [3, 6], mythicFragments: [2, 4], skillBooks: [1, 2], bossTokens: [10, 16], chests: [1, 2] },
    description: '传说中的龙神，每周降临一次，奖励极为丰厚',
  },
  {
    id: 'weekly_abyss_king',
    name: '深渊之王',
    element: 'dark',
    levelScale: 1.5,
    baseStats: { hp: 1100, atk: 400, def: 220, spd: 170, crit: 30, critDmg: 225 },
    skills: ['basic_attack', 'void_collapse', 'chaos_nova', 'boss_rage', 'time_stop', 'soul_drain'],
    expReward: [1500, 2500],
    goldReward: [600, 1100],
    dropTable: { crystals: [8, 15], mythicFragments: [3, 6], evolutionStones: [4, 8], skillBooks: [1, 3], bossTokens: [10, 16], chests: [2, 3] },
    description: '深渊的统治者，每周一战，奖励传说级',
  },
  {
    id: 'weekly_celestial_emperor',
    name: '天界皇帝',
    element: 'light',
    levelScale: 1.5,
    baseStats: { hp: 1300, atk: 320, def: 280, spd: 140, crit: 20, critDmg: 200 },
    skills: ['basic_attack', 'divine_judgment', 'jade_rabbit_blessing', 'boss_rage', 'time_stop', 'iron_defense'],
    expReward: [1500, 2500],
    goldReward: [600, 1100],
    dropTable: { food: [15, 25], potions: [5, 8], crystals: [6, 12], evolutionStones: [3, 7], mythicFragments: [2, 5], bossTokens: [10, 16], chests: [1, 2] },
    description: '统治天界的皇帝，治愈与裁决之力无可匹敌',
  },
  {
    id: 'weekly_divine_beast_emperor',
    name: '万象神兽帝君',
    element: 'wind',
    levelScale: 1.55,
    baseStats: { hp: 1380, atk: 345, def: 255, spd: 168, crit: 24, critDmg: 212 },
    skills: ['basic_attack', 'wind_slash', 'power_strike', 'divine_judgment', 'boss_rage', 'time_stop'],
    expReward: [1650, 2700],
    goldReward: [680, 1180],
    dropTable: { divineSigils: [8, 12], crystals: [6, 10], mythicFragments: [2, 4], bossTokens: [10, 16], skillBooks: [1, 2], chests: [1, 2] },
    description: '统御神兽领域的帝君，每周轮转降临，掉落神兽契约核心资源',
    isDivine: true,
  },
];

/**
 * 等级 Boss（每50级一个里程碑，永久可挑战，每次挑战消耗Boss徽记）
 */
export const LEVEL_BOSSES = [
  {
    id: 'level_boss_50',
    name: '试炼守卫·炎',
    requiredLevel: 50,
    element: 'fire',
    baseStats: { hp: 800, atk: 220, def: 160, spd: 120, crit: 18, critDmg: 180 },
    skills: ['basic_attack', 'inferno', 'hellfire_storm', 'boss_rage', 'terror_roar', 'dragon_breath'],
    expReward: [800, 1200],
    goldReward: [300, 500],
    dropTable: { crystals: [3, 6], evolutionStones: [2, 4], mythicFragments: [1, 2], skillBooks: [1, 1], bossTokens: [6, 10], chests: [1, 1] },
    tokenCost: 1,
    description: 'Lv.50 里程碑守卫，炎属性试炼',
  },
  {
    id: 'level_boss_100',
    name: '试炼守卫·渊',
    requiredLevel: 100,
    element: 'dark',
    baseStats: { hp: 1500, atk: 380, def: 280, spd: 160, crit: 24, critDmg: 200 },
    skills: ['basic_attack', 'void_collapse', 'chaos_nova', 'boss_rage', 'time_stop', 'soul_drain'],
    expReward: [2000, 3000],
    goldReward: [700, 1200],
    dropTable: { crystals: [6, 12], evolutionStones: [4, 8], mythicFragments: [3, 5], skillBooks: [1, 2], bossTokens: [8, 12], chests: [2, 3] },
    tokenCost: 2,
    description: 'Lv.100 里程碑守卫，深渊试炼',
  },
  {
    id: 'level_boss_150',
    name: '试炼守卫·圣',
    requiredLevel: 150,
    element: 'light',
    baseStats: { hp: 2500, atk: 550, def: 400, spd: 200, crit: 28, critDmg: 220 },
    skills: ['basic_attack', 'divine_judgment', 'absolute_zero', 'boss_rage', 'time_stop', 'jade_rabbit_blessing'],
    expReward: [4000, 6000],
    goldReward: [1200, 2000],
    dropTable: { crystals: [10, 20], evolutionStones: [6, 12], mythicFragments: [5, 10], skillBooks: [2, 3], bossTokens: [12, 18], chests: [3, 5] },
    tokenCost: 3,
    description: 'Lv.150 里程碑守卫，圣光试炼',
  },
  {
    id: 'level_boss_200',
    name: '试炼守卫·混沌',
    requiredLevel: 200,
    element: 'dark',
    baseStats: { hp: 4000, atk: 800, def: 580, spd: 250, crit: 35, critDmg: 250 },
    skills: ['basic_attack', 'chaos_nova', 'void_collapse', 'boss_rage', 'time_stop', 'hellfire_storm'],
    expReward: [8000, 12000],
    goldReward: [2000, 3500],
    dropTable: { crystals: [20, 40], evolutionStones: [10, 20], mythicFragments: [10, 20], skillBooks: [3, 5], bossTokens: [18, 28], chests: [5, 8] },
    tokenCost: 5,
    description: 'Lv.200 终极里程碑守卫，混沌之力的极致试炼',
  },
];

/**
 * 神兽领域 Boss 池（每日Boss池扩充，神兽主题）
 */
export const DIVINE_BOSS_POOL = [
  {
    id: 'divine_qilin_king',
    name: '麒麟神王',
    element: 'thunder',
    levelScale: 1.3,
    baseStats: { hp: 580, atk: 200, def: 160, spd: 130, crit: 22, critDmg: 188 },
    skills: ['basic_attack', 'thunder_bolt', 'battle_cry', 'divine_judgment', 'boss_rage', 'time_stop'],
    expReward: [400, 650],
    goldReward: [200, 380],
    dropTable: { crystals: [2, 4], evolutionStones: [2, 3], mythicFragments: [0, 1], bossTokens: [4, 7], divineSigils: [3, 5] },
    description: '神兽领域的麒麟神王，雷光护体，攻守兼备',
    isDivine: true,
  },
  {
    id: 'divine_phoenix_lord',
    name: '凤凰神君',
    element: 'fire',
    levelScale: 1.3,
    baseStats: { hp: 520, atk: 230, def: 140, spd: 145, crit: 26, critDmg: 198 },
    skills: ['basic_attack', 'phoenix_flame', 'inferno', 'fire_strike', 'boss_rage', 'terror_roar'],
    expReward: [400, 650],
    goldReward: [200, 380],
    dropTable: { skillBooks: [1, 2], crystals: [2, 3], evolutionStones: [1, 3], bossTokens: [4, 7], divineSigils: [3, 5] },
    description: '神兽领域的凤凰神君，烈焰焚天，涅槃之力无可匹敌',
    isDivine: true,
  },
  {
    id: 'divine_xuanwu_sovereign',
    name: '玄武神皇',
    element: 'water',
    levelScale: 1.3,
    baseStats: { hp: 700, atk: 170, def: 220, spd: 80, crit: 12, critDmg: 158 },
    skills: ['basic_attack', 'tidal_wave', 'iron_defense', 'water_blast', 'boss_rage', 'time_stop'],
    expReward: [400, 650],
    goldReward: [200, 380],
    dropTable: { breakthroughMats: [1, 2], crystals: [2, 4], evolutionStones: [2, 4], bossTokens: [4, 7], divineSigils: [3, 5] },
    description: '神兽领域的玄武神皇，防御无双，水属性天赋极强',
    isDivine: true,
  },
  {
    id: 'divine_baihu_general',
    name: '白虎神将',
    element: 'wind',
    levelScale: 1.32,
    baseStats: { hp: 560, atk: 228, def: 150, spd: 152, crit: 28, critDmg: 202 },
    skills: ['basic_attack', 'wind_slash', 'double_strike', 'power_strike', 'boss_rage', 'terror_roar'],
    expReward: [420, 680],
    goldReward: [210, 390],
    dropTable: { skillBooks: [1, 2], bossTokens: [4, 7], divineSigils: [3, 5], crystals: [2, 3] },
    description: '神兽领域的白虎神将，擅长高速压制与连续追击',
    isDivine: true,
  },
  {
    id: 'divine_pixiu_chancellor',
    name: '天禄貔貅相',
    element: 'light',
    levelScale: 1.28,
    baseStats: { hp: 610, atk: 188, def: 182, spd: 108, crit: 18, critDmg: 180 },
    skills: ['basic_attack', 'light_beam', 'battle_cry', 'divine_judgment', 'iron_defense', 'boss_rage'],
    expReward: [410, 670],
    goldReward: [260, 480],
    dropTable: { crystals: [2, 4], bossTokens: [4, 7], divineSigils: [3, 5] },
    description: '执掌神域财运的貔貅相，掉落偏向金币与契约资源',
    isDivine: true,
  },
];

// 将神兽Boss加入每日Boss池
DAILY_BOSS_POOL.push(...DIVINE_BOSS_POOL);

// v1.0.56：HSR 联动 Boss 并入每日 Boss 池（部分高等级作为周本候补）
DAILY_BOSS_POOL.push(...WARP_HSR_BOSS_POOL);
WEEKLY_BOSS_POOL.push(
  WARP_HSR_BOSS_POOL.find(b => b.id === 'hsr_boss_phantylia'),
  WARP_HSR_BOSS_POOL.find(b => b.id === 'hsr_boss_cirrus'),
  WARP_HSR_BOSS_POOL.find(b => b.id === 'hsr_boss_deer'),
);

/**
 * 获取当前可挑战的等级Boss列表
 */
export function getAvailableLevelBosses(playerLevel) {
  return LEVEL_BOSSES.filter(b => playerLevel >= b.requiredLevel);
}
