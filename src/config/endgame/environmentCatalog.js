/**
 * 环境效果目录：终局三玩法复用；由 modesCatalog 引用
 */

export const ENVIRONMENT_IDS = {
  /** 当期增益 + 敌方易伤 + 湍流 */
  weekly_mixed: {
    id: 'weekly_mixed',
    label: '当期·混色增益',
    playerAtkPct: 0.08,
    playerSpdPct: 0.05,
    enemyDamageTakenPct: -0.1,
    enemyAtkPct: 0.04,
    turbulenceEvery: 4,
    turbulenceMessage: '【湍流·关卡】双方获得少量能量（虚构叙事同款机制演示）',
    turbulenceEnergyBump: 4,
    openingLogs: ['【环境·当期】我方攻击与速度提升，敌方受到额外伤害'],
    stageRule: 'half_zone_paths_2',
    requiresDistinctPaths: 2,
  },
  /** 虚构：强调群攻计分 */
  fiction_scoring: {
    id: 'fiction_scoring',
    label: '叙事·连击湍流',
    playerAtkPct: 0.06,
    enemyDamageTakenPct: -0.06,
    turbulenceEvery: 3,
    turbulenceMessage: '【湍流·叙事】场地鼓励高频出手',
    turbulenceEnergyBump: 2,
    openingLogs: ['【环境·叙事】伤害累计计入虚构积分'],
    stageRule: 'min_team_size_2',
    minTeamSize: 2,
  },
  /** 末日：Boss 弱点环境 */
  apocalypse_weakness: {
    id: 'apocalypse_weakness',
    label: '幻影·弱点舞台',
    weaknessBonusElement: 'thunder',
    weaknessBonusPct: 0.15,
    enemyAtkPct: 0.08,
    playerDamageTakenPct: 0.05,
    openingLogs: ['【环境·幻影】雷属性对首领额外易伤；敌方攻击提高'],
    stageRule: 'boss_rush',
  },
};

export function getEnvironment(envId) {
  return ENVIRONMENT_IDS[envId] || ENVIRONMENT_IDS.weekly_mixed;
}
