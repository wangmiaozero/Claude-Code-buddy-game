/**
 * 收藏进度计算 / 怪物图鉴状态
 */

import { getAllPetTemplates } from '../config/pets.config.js';
import { MONSTER_CODEX, MONSTER_CODEX_MAP } from './collectionData.js';

const PET_TEMPLATES = getAllPetTemplates();
const PET_SERIES = ['zodiac', 'cute', 'divine'];

function countMonsterByTier(monsterDex, tier) {
  return MONSTER_CODEX.filter(entry => entry.tier === tier && monsterDex[entry.id]?.seenAt).length;
}

export function calcCollectionProgress(pets, monsterDex = {}) {
  const ownedIds = new Set(pets.map(p => p.speciesId));
  const zodiacTemplates  = PET_TEMPLATES.filter(t => t.series === 'zodiac');
  const cuteTemplates    = PET_TEMPLATES.filter(t => t.series === 'cute');
  const divineTemplates  = PET_TEMPLATES.filter(t => t.series === 'divine');
  const seenMonsterCount = MONSTER_CODEX.filter(entry => monsterDex[entry.id]?.seenAt).length;
  const defeatedMonsterCount = MONSTER_CODEX.filter(entry => (monsterDex[entry.id]?.defeatedCount || 0) > 0).length;

  return {
    total: ownedIds.size,
    totalMax: PET_TEMPLATES.length,
    zodiac: zodiacTemplates.filter(t => ownedIds.has(t.id)).length,
    zodiacMax: zodiacTemplates.length,
    cute: cuteTemplates.filter(t => ownedIds.has(t.id)).length,
    cuteMax: cuteTemplates.length,
    divine: divineTemplates.filter(t => ownedIds.has(t.id)).length,
    divineMax: divineTemplates.length,
    monsterSeen: seenMonsterCount,
    monsterMax: MONSTER_CODEX.length,
    monsterDefeated: defeatedMonsterCount,
    monsterNormal: countMonsterByTier(monsterDex, 'normal'),
    monsterNormalMax: MONSTER_CODEX.filter(item => item.tier === 'normal').length,
    monsterElite: countMonsterByTier(monsterDex, 'elite'),
    monsterEliteMax: MONSTER_CODEX.filter(item => item.tier === 'elite').length,
    monsterBoss: countMonsterByTier(monsterDex, 'boss'),
    monsterBossMax: MONSTER_CODEX.filter(item => item.tier === 'boss').length,
    combinedTotal: ownedIds.size + seenMonsterCount,
    combinedMax: PET_TEMPLATES.length + MONSTER_CODEX.length,
  };
}

export function recordMonsterEncounter(monsterDex = {}, enemy, won = false, ts = Date.now()) {
  if (!enemy?.id || !MONSTER_CODEX_MAP[enemy.id]) return monsterDex || {};
  const current = monsterDex[enemy.id] || {};
  return {
    ...monsterDex,
    [enemy.id]: {
      id: enemy.id, name: enemy.name, element: enemy.element,
      seenAt: current.seenAt || ts, lastSeenAt: ts,
      seenCount: (current.seenCount || 0) + 1,
      defeatedCount: (current.defeatedCount || 0) + (won ? 1 : 0),
      lastDefeatedAt: won ? ts : (current.lastDefeatedAt || 0),
      bestLevel: Math.max(current.bestLevel || 0, enemy.level || 0),
      source: MONSTER_CODEX_MAP[enemy.id].source,
      tier: MONSTER_CODEX_MAP[enemy.id].tier,
    },
  };
}

export function buildMonsterDexStatus(monsterDex = {}) {
  return MONSTER_CODEX.map(entry => {
    const state = monsterDex[entry.id] || null;
    return {
      ...entry,
      seen: Boolean(state?.seenAt),
      defeated: (state?.defeatedCount || 0) > 0,
      seenCount: state?.seenCount || 0,
      defeatedCount: state?.defeatedCount || 0,
      bestLevel: state?.bestLevel || 0,
    };
  });
}

export function buildMissingPetSuggestions(pets) {
  const ownedIds = new Set(pets.map(p => p.speciesId));
  const seriesPriority = { divine: 0, zodiac: 1, cute: 2 };
  return PET_TEMPLATES
    .filter(template => !ownedIds.has(template.id))
    .sort((a, b) => (seriesPriority[a.series] || 9) - (seriesPriority[b.series] || 9))
    .slice(0, 6)
    .map(template => {
      if (template.series === 'divine') {
        return { id: template.id, label: template.name, gap: 1, source: '神兽契约', hint: '刷神兽领域裂隙 / 神兽 Boss 积累神兽印记后前往神兽契约签订' };
      }
      return { id: template.id, label: template.name, gap: 1, source: '新手随机 / 后续扩展获取', hint: '继续推进收藏奖励与后续版本内容获取' };
    });
}

export function buildMissingMonsterSuggestions(monsterDex = {}) {
  return buildMonsterDexStatus(monsterDex)
    .filter(entry => !entry.seen)
    .sort((a, b) => a.recommendedLevel - b.recommendedLevel)
    .slice(0, 6)
    .map(entry => ({ id: entry.id, label: entry.name, gap: 1, source: entry.source, hint: entry.sourceHint }));
}

export function getSeriesProgressRows(pets) {
  const progress = calcCollectionProgress(pets || []);
  return PET_SERIES.map(series => ({
    series, name: { zodiac: '十二生肖', cute: '萌宠系列', divine: '神兽系列' }[series] || series,
    current: progress[series], max: progress[`${series}Max`],
  }));
}
