import { isZh } from './index.js';

const UNIT_NAME_MAP = {
  // Warp Lane Characters (HSR Collab)
  warp_jingyuan: 'Jing Yuan',
  char_jing_yuan: 'Jing Yuan',
  warp_sparkle: 'Sparkle',
  char_sparkle: 'Sparkle',
  warp_robin: 'Robin',
  char_robin: 'Robin',
  warp_aventurine: 'Aventurine',
  char_aventurine: 'Aventurine',
  warp_acheron: 'Acheron',
  char_acheron: 'Acheron',
  warp_ruanmei: 'Ruan Mei',
  char_ruan_mei: 'Ruan Mei',
  warp_fuxuan: 'Fu Xuan',
  char_fu_xuan: 'Fu Xuan',
  warp_jingliu: 'Jingliu',
  char_jingliu: 'Jingliu',

  // Summons
  lightning_lord: 'Lightning Lord',
  memory_echo: 'Memosprite',
  enemy_drone: 'Support Drone',

  // Daily Bosses
  daily_flame_tyrant: 'Flame Tyrant',
  daily_tide_sovereign: 'Tide Sovereign',
  daily_storm_herald: 'Storm Herald',
  daily_thunder_emperor: 'Thunder Emperor',
  daily_shadow_lord: 'Shadow Lord',
  daily_holy_guardian: 'Holy Guardian',

  // Weekly Bosses
  weekly_dragon_god: 'Dragon God',
  weekly_abyss_king: 'Abyss King',
  weekly_celestial_emperor: 'Celestial Emperor',
  weekly_divine_beast_emperor: 'Divine Beast Emperor',

  // Level Bosses
  level_boss_50: 'Trial Guardian · Flame',
  level_boss_100: 'Trial Guardian · Abyss',
  level_boss_150: 'Trial Guardian · Holy',
  level_boss_200: 'Trial Guardian · Chaos',

  // Divine Beast Bosses
  divine_qilin_king: 'Divine Qilin King',
  thunder_qilin: 'Thunder Qilin',
  divine_phoenix_lord: 'Divine Phoenix Lord',
  phoenix_warrior: 'Phoenix Warrior',
  divine_xuanwu_sovereign: 'Divine Xuanwu Sovereign',
  xuanwu_sentinel: 'Xuanwu Sentinel',
  divine_baihu_general: 'Divine Baihu General',
  divine_pixiu_chancellor: 'Divine Pixiu Chancellor',
  pixiu_treasurer: 'Pixiu Treasurer',
  dragon_tortoise_colossus: 'Dragon Tortoise Colossus',
  azure_eagle_soarer: 'Azure Eagle Soarer',

  // Common Enemies
  stone_golem: 'Stone Golem',
  ancient_dragon: 'Ancient Dragon',
  void_titan: 'Void Titan',
  flame_beast: 'Flame Beast',
  dark_bat: 'Shadow Bat',
  thunder_bird: 'Thunderbird',
  goblin: 'Goblin',
  wolf: 'Wolf',
  white_tiger_hunter: 'White Tiger Stalker',
  slime: 'Slime',
  skeleton: 'Skeleton',
  zombie: 'Zombie',
  ghost: 'Ghost',
  demon: 'Demon',
  dragon: 'Dragon',
  phoenix: 'Phoenix',

  // HSR Collab Enemies
  silvermane_guard: 'Silvermane Guard',
  voidranger: 'Voidranger',
  fragmentum: 'Fragmentum',
  antimatter_legion: 'Antimatter Legion',
};

function hasChinese(text = '') {
  return /[\u4e00-\u9fff]/.test(text);
}

function toTitleWord(word) {
  if (!word) return '';
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function formatIdLabel(id = '') {
  if (!id) return '';
  const normalized = id
    .replace(/^warp_/, '')
    .replace(/^char_/, '')
    .replace(/^enemy_/, '')
    .replace(/^boss_/, '')
    .replace(/^pet_/, '')
    .replace(/^scaled_/, 'scaled ')
    .replace(/[_-]+/g, ' ')
    .trim();
  return normalized
    .split(/\s+/)
    .map(toTitleWord)
    .join(' ');
}

function pickUnitKey(unit = {}) {
  return unit.characterTemplateId
    || unit.summonTemplateId
    || unit.speciesId
    || unit.id
    || unit.entityId
    || '';
}

export function getDisplayUnitName(unit) {
  if (!unit) return '';
  const rawName = unit.name || '';
  if (isZh()) return rawName;

  const key = pickUnitKey(unit);
  if (UNIT_NAME_MAP[key]) return UNIT_NAME_MAP[key];
  if (!hasChinese(rawName)) return rawName;

  const derived = formatIdLabel(key);
  return derived || rawName;
}

export function buildSummonDisplayName(templateId, ownerName, fallbackName = '') {
  if (isZh()) return fallbackName;
  if (templateId === 'memory_echo') return `${ownerName}'s Memosprite`;
  if (templateId === 'enemy_drone') return `${ownerName} · Support Drone`;
  if (templateId === 'lightning_lord') return 'Lightning Lord';
  return UNIT_NAME_MAP[templateId] || formatIdLabel(templateId) || fallbackName;
}
