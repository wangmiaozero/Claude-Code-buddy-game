/**
 * 终局三玩法：混沌回忆 / 虚构叙事 / 末日幻影（独立规则，共用环境目录）
 */

import { getEnvironment } from './environmentCatalog.js';

export const ENDGAME_MODES = {
  chaos: {
    id: 'chaos',
    name: '混沌回忆',
    description: '三连节点；继承 HP；按回合与存活评星；周期刷新最佳星数',
    staminaCost: 20,
    envId: 'weekly_mixed',
    nodes: 3,
    starTurnLimit: 22,
    rewardGoldPerStar: 80,
  },
  fiction: {
    id: 'fiction',
    name: '虚构叙事',
    description: '多波次补位；累计造成伤害为虚构积分；达阈值或清波即胜',
    staminaCost: 20,
    envId: 'fiction_scoring',
    waves: 4,
    winDamageThreshold: 45000,
    /** 清场胜利全额；仅达虚构伤害阈值而未清场时按此比例发金币（缓解「积分胜场经验偏高」） */
    rewardGoldOnClear: 500,
    scoreWinGoldMult: 0.45,
  },
  apocalypse: {
    id: 'apocalypse',
    name: '末日幻影',
    description: '单体首领；弱点环境；限时回合评星',
    staminaCost: 25,
    envId: 'apocalypse_weakness',
    turnLimit3Star: 28,
    rewardGoldPerStar: 120,
  },
};

export function resolveModeEnvironment(modeId) {
  const m = ENDGAME_MODES[modeId];
  if (!m) return { mode: null, env: getEnvironment('weekly_mixed') };
  return { mode: m, env: { ...getEnvironment(m.envId), modeId } };
}
