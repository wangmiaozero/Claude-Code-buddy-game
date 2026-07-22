import { isZh } from './index.js';

const SKILL_NAME_MAP = {
  basic_attack: 'Basic Attack',
  summon_basic_attack: 'Memosprite Basic',
  fire_strike: 'Flame Strike',
  water_blast: 'Water Blast',
  wind_slash: 'Wind Slash',
  thunder_bolt: 'Thunder Bolt',
  light_beam: 'Holy Beam',
  dark_pulse: 'Shadow Pulse',
  double_strike: 'Double Strike',
  power_strike: 'Power Strike',
  battle_cry: 'Battle Cry',
  iron_defense: 'Iron Defense',
  quick_step: 'Quick Step',
  weaken: 'Weaken',
  heal: 'Heal',
  inferno: 'Inferno',
  tidal_wave: 'Tidal Wave',
  divine_judgment: 'Divine Judgment',
  shadow_annihilation: 'Shadow Annihilation',
  mythic_burst: 'Mythic Burst',
  thunder_dash: 'Thunder Dash',
  iron_head: 'Iron Head',
  tiger_roar: 'Tiger Roar',
  moonlight_shield: 'Moonlight Shield',
  dragon_aura: 'Dragon Aura',
  poison_mist: 'Poison Mist',
  dot_collapse: 'DoT Collapse',
  gale_kick: 'Gale Kick',
  holy_shelter: 'Holy Shelter',
  seventy_two_changes: 'Seventy-two Changes',
  phoenix_cry: 'Phoenix Cry',
  loyal_guard: 'Loyal Guard',
  fortune_roll: 'Fortune Roll',
  dragon_breath: 'Dragon Breath',
  monkey_king_staff: 'Monkey King Staff',
  phoenix_flame: 'Phoenix Flame',
  jade_rabbit_blessing: 'Jade Rabbit Blessing',
  lazy_burst: 'Lazy Burst',
  butt_slam: 'Butt Slam',
  cheek_bomb: 'Cheek Bomb',
  bamboo_dash: 'Bamboo Dash',
  rainbow_charge: 'Rainbow Charge',
  ice_stomp: 'Ice Stomp',
  phantom_clone: 'Phantom Clone',
  elegant_counter: 'Elegant Counter',
  tricolor_scratch: 'Tricolor Scratch',
  avalanche_charge: 'Avalanche Charge',
  shiba_smile: 'Shiba Smile',
  holy_sprint: 'Holy Sprint',
  lucky_strawberry: 'Lucky Strawberry',
  marshmallow_heal: 'Marshmallow Heal',
  bee_sting_combo: 'Bee Sting Combo',
  hatch_burst: 'Hatch Burst',
  terror_roar: 'Terror Roar',
  venom_bite: 'Venom Bite',
  earth_shatter: 'Earth Shatter',
  soul_drain: 'Soul Drain',
  boss_rage: 'Boss Rage',
  void_collapse: 'Void Collapse',
  absolute_zero: 'Absolute Zero',
  hellfire_storm: 'Hellfire Storm',
  time_stop: 'Time Stop',
  chaos_nova: 'Chaos Nova',
  slime_water_blast: 'Slime Water Blast',
  warp_jing_skill: 'Rifting Zenith',
  warp_jing_ultimate: 'Lightbringer',
  warp_sparkle_skill: 'Dreamdiver',
  warp_sparkle_ultimate: 'Solo Act',
  warp_robin_skill: 'Verse of Splendor',
  warp_robin_ultimate: 'Thousand Chords',
  warp_aventurine_skill: 'Stone Dice',
  warp_aventurine_ultimate: 'Roulette Marquis',
  warp_lord_strike: 'Lightning Lord Strike',
  warp_acheron_skill: 'Fivefold Thunder Rend',
  warp_acheron_ultimate: 'Crimson Dream Sever',
  warp_ruanmei_skill: 'Echo Beyond Strings',
  warp_ruanmei_ultimate: 'Petal Silk',
  warp_fuxuan_skill: 'Array of Fortune',
  warp_fuxuan_ultimate: 'Taiyi Revelation',
  warp_jingliu_skill: 'Moonlit Frostflow',
  warp_jingliu_ultimate: 'Blossom of Ruin',
};

const SKILL_DESC_MAP = {
  basic_attack: 'Deal damage equal to 100% ATK.',
  summon_basic_attack: 'Basic attack for summoned units, inherits part of the owner’s stats.',
  battle_cry: 'Increase own ATK by 30% for 3 turns.',
  iron_defense: 'Increase own DEF by 40% for 3 turns.',
  quick_step: 'Increase own SPD by 50% for 2 turns.',
  dark_pulse: 'Shadow damage that erodes the target.',
  soul_drain: 'Dark damage and heal self for part of the damage pattern.',
  warp_jing_skill: 'Lightning AoE skill; adds Lightning Lord hits and triggers the Jing Yuan passive.',
  warp_jing_ultimate: 'Lightning ultimate; adds Lightning Lord hits.',
  warp_sparkle_skill: 'Advance one ally and grant CRIT DMG support.',
  warp_sparkle_ultimate: 'Ultimate that buffs the whole team.',
  warp_robin_skill: 'Single-target Physical skill.',
  warp_robin_ultimate: 'Concerto ultimate that advances and buffs the team.',
  warp_aventurine_skill: 'Imaginary damage and teamwide shields.',
  warp_aventurine_ultimate: 'AoE Imaginary damage and follow-up shield extension.',
  warp_lord_strike: 'Lightning Lord follow-up strike.',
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
  return id
    .replace(/^warp_/, '')
    .replace(/[_-]+/g, ' ')
    .split(/\s+/)
    .map(toTitleWord)
    .join(' ');
}

export function getDisplaySkillName(skillId, fallbackName = '') {
  if (isZh()) return fallbackName;
  if (SKILL_NAME_MAP[skillId]) return SKILL_NAME_MAP[skillId];
  if (!hasChinese(fallbackName)) return fallbackName;
  return formatIdLabel(skillId) || fallbackName;
}

export function getDisplaySkillDescription(skillId, fallbackDesc = '') {
  if (isZh()) return fallbackDesc;
  if (SKILL_DESC_MAP[skillId]) return SKILL_DESC_MAP[skillId];
  return fallbackDesc;
}
