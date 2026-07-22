/**
 * 无限塔 / 事件副本：动态敌人构建 + 塔奖励计算
 */

const ELEMENTS = ['fire', 'water', 'wind', 'thunder', 'light', 'dark'];

export function buildTowerEnemy(floor, playerLevel) {
  const isBoss = floor % 5 === 0;
  const mult = 1 + floor * 0.08 + (isBoss ? 0.35 : 0);
  const element = ELEMENTS[(floor - 1) % ELEMENTS.length];
  const enemyLevel = Math.max(1, playerLevel + Math.floor(floor / 2));

  const skillPool = isBoss
    ? ['basic_attack', 'power_strike', 'battle_cry', 'time_stop', 'divine_judgment', 'chaos_nova']
    : ['basic_attack', 'double_strike', 'battle_cry', 'weaken', 'quick_step'];

  return {
    id: `tower_floor_${floor}`,
    name: isBoss ? `塔主幻影·第${floor}层` : `高塔守卫·第${floor}层`,
    element, level: enemyLevel,
    rarity: isBoss ? 'legendary' : 'epic',
    tier: isBoss ? 'elite' : 'normal',
    isBoss,
    baseStats: {
      hp: Math.floor((220 + floor * 40 + playerLevel * 4) * mult),
      atk: Math.floor((55 + floor * 8 + playerLevel * 1.2) * mult),
      def: Math.floor((30 + floor * 6 + playerLevel * 0.8) * mult),
      spd: Math.floor((24 + floor * 1.5) * (isBoss ? 1.1 : 1)),
      crit: Math.min(35, 10 + Math.floor(floor * 0.5)),
      critDmg: 145 + floor * 2, growth: 1,
    },
    skills: skillPool,
    expReward: [220 + floor * 28, 300 + floor * 35],
    goldReward: [100 + floor * 14, 140 + floor * 18],
    dropTable: {},
  };
}

export function buildEventEnemy(event, tier, playerLevel) {
  const mult = 0.95 + tier * 0.25;
  const enemyLevel = Math.max(1, playerLevel + tier * 3);
  return {
    id: `${event.id}_t${tier}`,
    name: `${event.enemyName || event.name}·T${tier}`,
    element: event.element, level: enemyLevel,
    rarity: tier >= 4 ? 'legendary' : 'epic',
    tier: tier >= 4 ? 'elite' : 'normal',
    isBoss: tier >= 5,
    baseStats: {
      hp: Math.floor((260 + tier * 80 + playerLevel * 4) * mult),
      atk: Math.floor((65 + tier * 12 + playerLevel * 1.4) * mult),
      def: Math.floor((38 + tier * 9 + playerLevel * 1.0) * mult),
      spd: Math.floor((28 + tier * 4) * mult),
      crit: 12 + tier * 2, critDmg: 150 + tier * 6, growth: 1,
    },
    skills: event.skills,
    expReward: [260 + tier * 60, 340 + tier * 72],
    goldReward: [120 + tier * 40, 180 + tier * 60],
    dropTable: {},
  };
}

export function calcTowerExtraRewards(floor, firstClear) {
  if (firstClear) {
    return {
      gold: 180 + floor * 35,
      relicDust: 10 + floor * 4,
      crystals: floor % 5 === 0 ? 2 + Math.floor(floor / 10) : 0,
      lightConeCores: floor % 3 === 0 ? 2 + Math.floor(floor / 6) : 0,
      skillBooks: floor % 10 === 0 ? 1 : 0,
    };
  }
  return { gold: 80 + floor * 15, relicDust: 4 + Math.floor(floor / 3) };
}
