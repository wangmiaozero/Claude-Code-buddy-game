import { isZh, t } from '../../i18n/index.js';
import { getDisplayUnitName } from '../../i18n/displayUnits.js';

const WARP_BATTLE_VOICES = {
  warp_jingyuan: {
    ultimateActivate: '该出奇兵了。',
    ultimateCast: '煌煌威灵，遵吾敕命。斩无赦！',
    skill: ['兵戈，无情！', '雷霆，在此！'],
    technique: '急如律令。',
    victory: '战事如棋，局局新啊。',
  },
  warp_sparkle: {
    ultimateActivate: '来捉迷藏呀。',
    ultimateCast: '愚者千面，游戏人间…你，会找到答案么？',
    skill: ['不能动摇哦。', '再加把劲呢？'],
    technique: '你看~',
    victory: '今天真是个好日子~',
  },
  warp_robin: {
    ultimateActivate: '今夜，灵魂彼此相拥。',
    ultimateCast: '今夜，群星因我回响。',
    skill: ['谐乐，即将齐奏。', '万籁，再次共鸣。'],
    technique: '演出开始~',
    victory: '愿你能在歌中寻得安宁。',
  },
  warp_aventurine: {
    ultimateActivate: '骰子已经掷下。',
    ultimateCast: '一无所有？或者，赢下所有！',
    skill: ['全押了，我买单。', '不用问，随便花。'],
    technique: '试试手气。',
    victory: '理所当然的胜利。',
  },
  warp_acheron: {
    ultimateActivate: '我为逝者哀哭……',
    ultimateCast: '暮雨，终将落下。',
    skill: ['此生如朝露，身名俱灭。', '忘川无波澜，引渡徘徊。'],
    technique: '流淌吧…过往的刀光。',
    victory: '又多了一份血债。',
  },
  warp_ruanmei: {
    ultimateActivate: '生命里的每一片花瓣……',
    ultimateCast: '无论何时盛放，都会有被风吹落的…那一天。',
    skill: ['琴音周而复始。'],
    technique: '余音不绝。',
    victory: '生灵…真是奇妙。',
  },
  warp_fuxuan: {
    ultimateActivate: '世间万物自有其法……',
    ultimateCast: '但换斗移星，谋事，在人！',
    skill: ['相与为一。', '上下象易。'],
    technique: '颠扑不破。',
    victory: '卜卦行道，变动不居。',
  },
  warp_jingliu: {
    ultimateActivate: '就让这一轮月华…',
    ultimateCast: '照彻万川！',
    skill: ['飞光流泻！'],
    technique: '乘月返真。',
    victory: '胜负之事，无需介怀。',
  },
};

function getWarpVoiceSet(actor) {
  if (!actor?.speciesId) return null;
  return WARP_BATTLE_VOICES[actor.speciesId] || null;
}

function nextRotatingLine(actor, key, candidates) {
  if (!Array.isArray(candidates) || candidates.length === 0) return null;
  if (candidates.length === 1) return candidates[0];
  const counters = actor.__warpBattleVoiceCounters || (actor.__warpBattleVoiceCounters = {});
  const index = counters[key] || 0;
  counters[key] = index + 1;
  return candidates[index % candidates.length];
}

function enNote(key) {
  return isZh() ? '' : ` ${t(key)}`;
}

function actorLabel(actor) {
  return getDisplayUnitName(actor);
}

export function getWarpSkillVoiceLines(actor, skillId, skill) {
  const voices = getWarpVoiceSet(actor);
  if (!voices || !skill) return [];

  if (skill.type === 'ultimate') {
    const lines = [];
    if (voices.ultimateActivate) {
      lines.push(`【终结技激活】${actorLabel(actor)}：${voices.ultimateActivate}${enNote('battle.voice.suffix.ultimate')}`);
    }
    if (voices.ultimateCast) {
      lines.push(`【终结技施放】${actorLabel(actor)}：${voices.ultimateCast}${enNote('battle.voice.suffix.ultimate')}`);
    }
    return lines;
  }

  const isBattleSkill = skillId && (
    skill.type === 'active'
    || skill.type === 'buff'
    || skill.type === 'debuff'
    || skill.type === 'heal'
  );
  if (!isBattleSkill) return [];

  const line = nextRotatingLine(actor, `skill:${skillId}`, voices.skill);
  return line ? [`【战技喊话】${actorLabel(actor)}：${line}${enNote('battle.voice.suffix.skill')}`] : [];
}

export function getWarpTechniqueCallout(combatants = []) {
  const actor = combatants.find(unit => getWarpVoiceSet(unit)?.technique);
  if (!actor) return null;
  return `【秘技喊话】${actorLabel(actor)}：${getWarpVoiceSet(actor).technique}${enNote('battle.voice.suffix.tech')}`;
}

export function getWarpVictoryCallouts(combatants = []) {
  const seen = new Set();
  return combatants
    .filter(unit => {
      if (!unit?.speciesId || seen.has(unit.speciesId)) return false;
      if (!getWarpVoiceSet(unit)?.victory) return false;
      seen.add(unit.speciesId);
      return true;
    })
    .map(unit => `【战斗胜利】${actorLabel(unit)}：${getWarpVoiceSet(unit).victory}${enNote('battle.voice.suffix.victory')}`);
}

export function getWarpUltimateCallout(actor, skill) {
  return getWarpSkillVoiceLines(actor, skill?.id, skill)[1] || null;
}
