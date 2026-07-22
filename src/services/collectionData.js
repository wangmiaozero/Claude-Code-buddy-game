/**
 * 收藏系统静态数据：图鉴 / 奖励配置 / 成就 / 称号
 */

import { getAllPetTemplates, PET_TEMPLATES } from '../config/pets.config.js';
import { ENEMY_TEMPLATES } from '../config/enemies.config.js';
import { DAILY_BOSS_POOL, WEEKLY_BOSS_POOL, LEVEL_BOSSES } from '../config/boss.config.js';

const allPetTemplates = getAllPetTemplates();

export const RESOURCE_LABELS = {
  gold: '金币', crystals: '星琼', starRailPass: '星轨通票', starRailSpecialPass: '星轨专票', food: '食物', trainingTickets: '训练券',
  evolutionStones: '进化材料', breakthroughMats: '突破材料', awakeningCores: '觉醒核心',
  skillBooks: '技能书', mythicFragments: '神话碎片', lightConeCores: '光锥核心',
  bossTokens: 'Boss徽记', relicDust: '遗器尘埃', divineSigils: '神兽印记',
  stamina: '体力', chests: '宝箱', potions: '恢复药剂',
  travelerGuides: '漫游指南', characterMaterials: '凝缩以太',
};

function normalizeMonsterEntry(entry, overrides = {}) {
  return {
    id: entry.id,
    name: entry.name,
    element: entry.element,
    tier: overrides.tier || entry.tier || (entry.requiredLevel ? 'boss' : 'normal'),
    source: overrides.source || entry.source || '野外遭遇',
    description: entry.description || '',
    recommendedLevel: overrides.recommendedLevel || entry.requiredLevel || entry.levelRange?.[0] || 1,
    tags: [...new Set([...(entry.tags || []), ...(overrides.tags || [])])],
    sourceHint: overrides.sourceHint || entry.sourceHint || overrides.source || entry.source || '战斗中可遭遇',
  };
}

export const MONSTER_CODEX = [
  ...ENEMY_TEMPLATES.map(entry => normalizeMonsterEntry(entry, {
    source: entry.tier === 'elite' ? '精英狩猎' : '普通战斗',
    sourceHint: entry.tier === 'elite' ? '在精英狩猎中反复挑战对应等级段' : '在普通战斗中刷对应等级段的野外敌人',
    tags: ['wild'],
  })),
  ...DAILY_BOSS_POOL.map(entry => normalizeMonsterEntry(entry, { tier: 'boss', source: '每日Boss', sourceHint: '每日 4:00 刷新的每日 Boss 池', tags: ['boss', 'daily_boss'] })),
  ...WEEKLY_BOSS_POOL.map(entry => normalizeMonsterEntry(entry, { tier: 'boss', source: '周本Boss', sourceHint: '每周一 4:00 刷新的周本 Boss 池', tags: ['boss', 'weekly_boss'] })),
  ...LEVEL_BOSSES.map(entry => normalizeMonsterEntry(entry, { tier: 'boss', source: '等级Boss', sourceHint: `达到 Lv.${entry.requiredLevel} 后挑战等级 Boss`, tags: ['boss', 'level_boss'] })),
];

export const MONSTER_CODEX_MAP = Object.fromEntries(MONSTER_CODEX.map(entry => [entry.id, entry]));

function buildCollectionRewards() {
  const totalPets = allPetTemplates.length;
  const totalMonsters = MONSTER_CODEX.length;
  const zodiacMax = allPetTemplates.filter(item => item.series === 'zodiac').length;
  const cuteMax = allPetTemplates.filter(item => item.series === 'cute').length;
  const divineMax = allPetTemplates.filter(item => item.series === 'divine').length;
  const monsterNormalMax = MONSTER_CODEX.filter(item => item.tier === 'normal').length;
  const monsterEliteMax = MONSTER_CODEX.filter(item => item.tier === 'elite').length;
  const monsterBossMax = MONSTER_CODEX.filter(item => item.tier === 'boss').length;

  return [
    { id: 'collect_1', type: 'total', threshold: 1, rewards: { gold: 200, food: 5 }, desc: '初次收藏' },
    { id: 'collect_3', type: 'total', threshold: 3, rewards: { gold: 500, crystals: 1 }, desc: '收藏 3 种宠物' },
    { id: 'collect_5', type: 'total', threshold: 5, rewards: { gold: 1000, trainingTickets: 3 }, desc: '收藏 5 种宠物' },
    { id: 'collect_10', type: 'total', threshold: 10, rewards: { gold: 2000, crystals: 2, evolutionStones: 2 }, desc: '收藏 10 种宠物' },
    { id: 'collect_15', type: 'total', threshold: 15, rewards: { gold: 3000, crystals: 3, skillBooks: 2 }, desc: '收藏 15 种宠物' },
    { id: 'collect_20', type: 'total', threshold: 20, rewards: { gold: 5000, crystals: 5, mythicFragments: 1 }, desc: '收藏 20 种宠物' },
    { id: 'collect_28', type: 'total', threshold: 28, rewards: { gold: 8000, crystals: 8, mythicFragments: 2 }, desc: '收藏 28 种宠物' },
    { id: 'collect_all', type: 'total', threshold: totalPets, rewards: { gold: 15000, crystals: 15, mythicFragments: 5, lightConeCores: 8 }, desc: '宠物全图鉴收藏' },
    { id: 'zodiac_3', type: 'zodiac', threshold: 3, rewards: { gold: 500, food: 5 }, desc: '生肖 3 种' },
    { id: 'zodiac_6', type: 'zodiac', threshold: 6, rewards: { gold: 1000, crystals: 1 }, desc: '生肖 6 种' },
    { id: 'zodiac_12', type: 'zodiac', threshold: zodiacMax, rewards: { gold: 3000, crystals: 3, evolutionStones: 3 }, desc: '十二生肖全收藏' },
    { id: 'cute_4', type: 'cute', threshold: 4, rewards: { gold: 500, food: 5 }, desc: '萌宠 4 种' },
    { id: 'cute_8', type: 'cute', threshold: 8, rewards: { gold: 1000, crystals: 1 }, desc: '萌宠 8 种' },
    { id: 'cute_16', type: 'cute', threshold: cuteMax, rewards: { gold: 3000, crystals: 3, skillBooks: 3 }, desc: '萌宠全收藏' },
    { id: 'divine_2', type: 'divine', threshold: 2, rewards: { gold: 800, crystals: 1, divineSigils: 2 }, desc: '神兽 2 种' },
    { id: 'divine_4', type: 'divine', threshold: 4, rewards: { gold: 1500, crystals: 2, evolutionStones: 2, divineSigils: 4 }, desc: '神兽 4 种' },
    { id: 'divine_8', type: 'divine', threshold: divineMax, rewards: { gold: 5000, crystals: 5, mythicFragments: 2, skillBooks: 3, divineSigils: 8 }, desc: '神兽全收藏' },
    { id: 'monster_seen_6', type: 'monster_total', threshold: 6, rewards: { gold: 800, relicDust: 12 }, desc: '发现 6 种怪物' },
    { id: 'monster_seen_12', type: 'monster_total', threshold: 12, rewards: { gold: 1600, crystals: 1, relicDust: 20 }, desc: '发现 12 种怪物' },
    { id: 'monster_seen_24', type: 'monster_total', threshold: 24, rewards: { gold: 3200, crystals: 2, skillBooks: 1, relicDust: 35 }, desc: '发现 24 种怪物' },
    { id: 'monster_seen_all', type: 'monster_total', threshold: totalMonsters, rewards: { gold: 9000, crystals: 6, bossTokens: 3, lightConeCores: 10 }, desc: '怪物全图鉴发现' },
    { id: 'monster_normal_half', type: 'monster_normal', threshold: Math.max(6, Math.floor(monsterNormalMax / 2)), rewards: { gold: 1200, food: 8, relicDust: 16 }, desc: '野怪图鉴过半' },
    { id: 'monster_normal_all', type: 'monster_normal', threshold: monsterNormalMax, rewards: { gold: 4200, crystals: 3, skillBooks: 2 }, desc: '野怪图鉴全收录' },
    { id: 'monster_elite_half', type: 'monster_elite', threshold: Math.max(3, Math.floor(monsterEliteMax / 2)), rewards: { gold: 1600, bossTokens: 1, divineSigils: 3 }, desc: '精英图鉴过半' },
    { id: 'monster_elite_all', type: 'monster_elite', threshold: monsterEliteMax, rewards: { gold: 5200, bossTokens: 2, mythicFragments: 1, divineSigils: 6 }, desc: '精英图鉴全收录' },
    { id: 'monster_boss_half', type: 'monster_boss', threshold: Math.max(3, Math.floor(monsterBossMax / 2)), rewards: { gold: 2400, bossTokens: 2, crystals: 2 }, desc: 'Boss 图鉴过半' },
    { id: 'monster_boss_all', type: 'monster_boss', threshold: monsterBossMax, rewards: { gold: 8800, bossTokens: 5, mythicFragments: 2, lightConeCores: 12 }, desc: 'Boss 图鉴全收录' },
    { id: 'collection_master', type: 'combined_total', threshold: totalPets + totalMonsters, rewards: { gold: 20000, crystals: 18, mythicFragments: 6, lightConeCores: 15 }, desc: '收藏总览全制霸' },
  ];
}

export const COLLECTION_REWARDS = buildCollectionRewards();

export const SERIES_ACHIEVEMENTS = [
  { id: 'zodiac_starter', name: '生肖初探', series: 'zodiac', condition: 1, desc: '收集第一只生肖宠物', reward: { gold: 300 } },
  { id: 'zodiac_half', name: '半数生肖', series: 'zodiac', condition: 6, desc: '收集 6 种不同生肖宠物', reward: { gold: 800, crystals: 1 } },
  { id: 'zodiac_master', name: '生肖大师', series: 'zodiac', condition: 12, desc: '集齐十二生肖', reward: { gold: 5000, crystals: 5, mythicFragments: 2 } },
  { id: 'cute_starter', name: '萌宠初见', series: 'cute', condition: 1, desc: '收集第一只萌宠', reward: { gold: 300 } },
  { id: 'cute_half', name: '萌宠半家', series: 'cute', condition: 8, desc: '收集 8 种不同萌宠', reward: { gold: 800, crystals: 1 } },
  { id: 'cute_master', name: '萌宠大家庭', series: 'cute', condition: 16, desc: '集齐全部萌宠', reward: { gold: 5000, crystals: 5, skillBooks: 5 } },
  { id: 'divine_starter', name: '神兽初遇', series: 'divine', condition: 1, desc: '收集第一只神兽', reward: { gold: 500, crystals: 1, divineSigils: 2 } },
  { id: 'divine_half', name: '神兽半数', series: 'divine', condition: 4, desc: '收集 4 种不同神兽', reward: { gold: 2000, crystals: 3, evolutionStones: 2, divineSigils: 4 } },
  { id: 'divine_master', name: '神兽召唤师', series: 'divine', condition: 8, desc: '集齐全部神兽', reward: { gold: 8000, crystals: 8, mythicFragments: 3, skillBooks: 3, lightConeCores: 5 } },
];

const TITLES = [
  { id: 'title_warp_lane', label: '限定', check: (pet) => PET_TEMPLATES[pet.speciesId]?.series === 'warp_lane' },
  { id: 'title_mythic',     label: '神话降临',   check: (pet) => pet.rarity === 'mythic' },
  { id: 'title_legendary',  label: '传说之宠',   check: (pet) => pet.rarity === 'legendary' },
  { id: 'title_epic',       label: '史诗伙伴',   check: (pet) => pet.rarity === 'epic' },
  { id: 'title_awakened',   label: '已觉醒',     check: (pet) => Boolean(pet.awakeningPassive) },
  { id: 'title_bt3',        label: '三阶突破',   check: (pet) => (pet.breakthroughStage || 0) >= 3 },
  { id: 'title_veteran',    label: '老伙伴',     check: (pet) => (pet.companionDays || 0) >= 30 },
  { id: 'title_companion',  label: '忠实伙伴',   check: (pet) => (pet.companionDays || 0) >= 7 },
  { id: 'title_warrior',    label: '百战老将',   check: (pet) => (pet.battleCount || 0) >= 100 },
  { id: 'title_fighter',    label: '战斗达人',   check: (pet) => (pet.battleCount || 0) >= 30 },
  { id: 'title_intimate',   label: '挚友',       check: (pet) => (pet.intimacy || 0) >= 200 },
];

export function getPetTitles(pet) {
  return TITLES.filter(t => t.check(pet)).slice(0, 3).map(t => t.label);
}

export function getPetPrimaryTitle(pet) {
  return getPetTitles(pet)[0] || null;
}

export function getCollectionSeriesName(series) {
  return { zodiac: '十二生肖', cute: '萌宠系列', divine: '神兽系列', warp_lane: '联动角色' }[series] || series;
}
