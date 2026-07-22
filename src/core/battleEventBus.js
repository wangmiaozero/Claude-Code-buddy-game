/**
 * 统一战斗事件总线：技能 / 光锥 / 行迹 / 命途效果复用同一套事件名与日志格式
 */

import { t } from '../i18n/index.js';

export const BATTLE_EVENT_TYPES = {
  FOLLOW_UP: 'follow_up',
  COUNTER: 'counter',
  WEAKNESS_BREAK: 'weakness_break',
  SUPER_BREAK: 'super_break',
  FREEZE: 'freeze',
  IMPRISON: 'imprison',
  ACTION_DELAY: 'action_delay',
  DOT_DETONATE: 'dot_detonate',
  SUMMON_SYNERGY: 'summon_synergy',
};

export function createBattleEventBus() {
  const history = [];
  return {
    /**
     * @returns {string} 可直接 push 到战斗日志的一行
     */
    emit(type, payload = {}) {
      const line = formatBattleEventLine(type, payload);
      if (line) history.push({ type, payload, line, t: Date.now() });
      return line || '';
    },
    getHistory() {
      return history.slice();
    },
  };
}

function formatBattleEventLine(type, p) {
  switch (type) {
    case BATTLE_EVENT_TYPES.FOLLOW_UP:
      return t('battle.event.follow', { ally: p.ally || '?', t: p.target || '?' });
    case BATTLE_EVENT_TYPES.COUNTER:
      return t('battle.event.counter', { d: p.defender || '?', a: p.attacker || '?' });
    case BATTLE_EVENT_TYPES.WEAKNESS_BREAK:
      return t('battle.event.break', { a: p.attacker || '?', d: p.defender || '?', dmg: p.dmg ?? 0 });
    case BATTLE_EVENT_TYPES.SUPER_BREAK:
      return t('battle.event.sbreak', { a: p.attacker || '?', extra: p.extra ?? 0 });
    case BATTLE_EVENT_TYPES.FREEZE:
      return t('battle.event.freeze', { t: p.target || '?' });
    case BATTLE_EVENT_TYPES.IMPRISON:
      return t('battle.event.imprison', { t: p.target || '?' });
    case BATTLE_EVENT_TYPES.ACTION_DELAY:
      return t('battle.event.delay', { t: p.target || '?', pct: Math.round((p.ratio || 0) * 100) });
    case BATTLE_EVENT_TYPES.DOT_DETONATE:
      return t('battle.event.dotDet', { dmg: p.dmg ?? 0 });
    case BATTLE_EVENT_TYPES.SUMMON_SYNERGY:
      return t('battle.event.summon', { name: p.name || '?', b: p.bonus ?? 0 });
    default:
      return '';
  }
}
