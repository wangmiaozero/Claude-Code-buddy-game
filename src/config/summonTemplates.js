/**
 * 召唤 / 忆灵 / 附属单位模板（继承比例可配置）
 */

export const SUMMON_TEMPLATES = {
  memory_echo: {
    id: 'memory_echo',
    namePattern: (ownerName) => `${ownerName}的忆灵`,
    inherit: { hp: 0.22, atk: 0.42, def: 0.28, spd: 0.92, crit: 0.88, critDmg: 0.95 },
    skills: ['summon_basic_attack'],
    battlePath: 'remembrance',
  },
  enemy_drone: {
    id: 'enemy_drone',
    namePattern: (ownerName) => `${ownerName}·支援机`,
    inherit: { hp: 0.38, atk: 0.48, def: 0.32, spd: 0.9, crit: 0.85, critDmg: 0.92 },
    skills: ['summon_basic_attack'],
    battlePath: 'erudition',
  },
  lightning_lord: {
    id: 'lightning_lord',
    namePattern: () => '神君',
    inherit: { hp: 0.02, atk: 1.15, def: 0.60, spd: 0.6, crit: 1.0, critDmg: 1.0 },
    fixedSpd: 100,
    skills: ['warp_lord_strike'],
    battlePath: 'erudition',
    untargetable: true,
    ignoreDamage: true,
  },
};
