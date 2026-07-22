/**
 * 秘技 / 战前技：开战前一次性效果（框架 + 样例）
 */

export const TECHNIQUES = {
  tech_sp_rally: {
    id: 'tech_sp_rally',
    name: '战前集结',
    description: '我方共享战技点 +2',
    apply: 'player_sp',
    value: 2,
  },
  tech_energy_pulse: {
    id: 'tech_energy_pulse',
    name: '蓄能脉冲',
    description: '我方全体能量 +30',
    apply: 'ally_energy',
    value: 30,
  },
  tech_enemy_slow: {
    id: 'tech_enemy_slow',
    name: '迟滞领域',
    description: '敌方全体行动条小幅推后',
    apply: 'enemy_delay',
    ratio: 0.12,
  },
  tech_sabotage: {
    id: 'tech_sabotage',
    name: '破韧侦察',
    description: '对敌方韧性造成少量削减',
    apply: 'enemy_toughness',
    ratio: 0.15,
  },
};

export const TECHNIQUE_LIST = Object.values(TECHNIQUES);
