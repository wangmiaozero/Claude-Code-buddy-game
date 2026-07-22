/**
 * 命途 / 战斗定位（机制向命名，避免与原作剧情绑定）
 */

import { getLang } from '../i18n/index.js';

export const PATH_IDS = {
  destruction: 'destruction',
  hunt: 'hunt',
  erudition: 'erudition',
  harmony: 'harmony',
  nihility: 'nihility',
  preservation: 'preservation',
  abundance: 'abundance',
  remembrance: 'remembrance',
};

export const PATH_META = {
  [PATH_IDS.destruction]: { labelZh: '毁灭', labelEn: 'Destruction', short: '对单爆发与溅射', dotBias: 0, followBias: 0.15 },
  [PATH_IDS.hunt]: { labelZh: '巡猎', labelEn: 'Hunt', short: '高速单体与追击', dotBias: 0, followBias: 0.35 },
  [PATH_IDS.erudition]: { labelZh: '智识', labelEn: 'Erudition', short: '群体与多段', dotBias: 0.05, followBias: 0 },
  [PATH_IDS.harmony]: { labelZh: '同谐', labelEn: 'Harmony', short: '增益与拉条', dotBias: 0, followBias: 0.1 },
  [PATH_IDS.nihility]: { labelZh: '虚无', labelEn: 'Nihility', short: '持续伤害与易伤', dotBias: 0.4, followBias: 0 },
  [PATH_IDS.preservation]: { labelZh: '存护', labelEn: 'Preservation', short: '护盾与承伤', dotBias: 0, followBias: 0 },
  [PATH_IDS.abundance]: { labelZh: '丰饶', labelEn: 'Abundance', short: '治疗与生存', dotBias: 0, followBias: 0 },
  [PATH_IDS.remembrance]: { labelZh: '记忆', labelEn: 'Remembrance', short: '冻结与召唤协同', dotBias: 0.1, followBias: 0.05 },
};

/** 生肖 + 萌宠 + 神兽 全物种命途 */
export const SPECIES_PATH = {
  rat: PATH_IDS.hunt,
  ox: PATH_IDS.preservation,
  tiger: PATH_IDS.destruction,
  rabbit: PATH_IDS.abundance,
  dragon: PATH_IDS.destruction,
  snake: PATH_IDS.nihility,
  horse: PATH_IDS.hunt,
  goat: PATH_IDS.abundance,
  monkey: PATH_IDS.harmony,
  rooster: PATH_IDS.hunt,
  dog: PATH_IDS.preservation,
  pig: PATH_IDS.abundance,
  orange_cat: PATH_IDS.hunt,
  corgi: PATH_IDS.preservation,
  hamster: PATH_IDS.erudition,
  red_panda: PATH_IDS.harmony,
  unicorn: PATH_IDS.abundance,
  penguin: PATH_IDS.preservation,
  fox: PATH_IDS.nihility,
  ragdoll: PATH_IDS.abundance,
  calico: PATH_IDS.hunt,
  samoyed: PATH_IDS.preservation,
  shiba: PATH_IDS.destruction,
  fawn: PATH_IDS.abundance,
  strawberry_rabbit: PATH_IDS.harmony,
  marshmallow_sheep: PATH_IDS.abundance,
  baby_bee: PATH_IDS.erudition,
  baby_chick: PATH_IDS.harmony,
  qilin: PATH_IDS.preservation,
  phoenix: PATH_IDS.destruction,
  xuanwu: PATH_IDS.preservation,
  zhuque: PATH_IDS.hunt,
  pixiu: PATH_IDS.preservation,
  longui: PATH_IDS.destruction,
  shenying: PATH_IDS.remembrance,
  baihu: PATH_IDS.hunt,
  warp_jingyuan: PATH_IDS.erudition,
  warp_sparkle: PATH_IDS.harmony,
  warp_robin: PATH_IDS.harmony,
  warp_aventurine: PATH_IDS.preservation,
  warp_acheron: PATH_IDS.hunt,
  warp_ruanmei: PATH_IDS.harmony,
  warp_fuxuan: PATH_IDS.preservation,
  warp_jingliu: PATH_IDS.destruction,
};

export function getPathForSpecies(speciesId) {
  return SPECIES_PATH[speciesId] || PATH_IDS.destruction;
}

export function getPathLabel(pathId) {
  const meta = PATH_META[pathId];
  if (!meta) return pathId;
  return getLang() === 'en' ? (meta.labelEn || meta.labelZh || pathId) : (meta.labelZh || pathId);
}

export function inferEnemyPath(enemy) {
  if (enemy?.battlePath && PATH_META[enemy.battlePath]) return enemy.battlePath;
  const bs = enemy?.baseStats || {};
  const spd = bs.spd || 100;
  const hp = bs.hp || 100;
  const atk = bs.atk || 100;
  const def = bs.def || 100;
  if (enemy?.tier === 'elite') {
    if (atk > def * 1.2) return PATH_IDS.erudition;
    return PATH_IDS.destruction;
  }
  if (hp > atk * 1.4 && def > atk * 0.9) return PATH_IDS.preservation;
  if (spd > 200) return PATH_IDS.hunt;
  if (atk > def && spd > 160) return PATH_IDS.destruction;
  if (enemy?.element === 'dark' || enemy?.element === 'wind') return PATH_IDS.nihility;
  return PATH_IDS.destruction;
}
