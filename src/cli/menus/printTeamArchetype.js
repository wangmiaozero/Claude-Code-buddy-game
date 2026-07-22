/**
 * 构筑分析 / Boss 战前：队伍流派展示
 */

import chalk from 'chalk';
import { getTeamPets } from '../../services/TeamService.js';
import { summarizeTeamArchetype } from '../../services/teamArchetypeSummary.js';
import { isZh, t } from '../../i18n/index.js';
import { getDisplayUnitName } from '../../i18n/displayUnits.js';

const ARCHETYPE_KEY_BY_ZH = new Map([
  ['超击破队', 'team.archetype.superBreak'],
  ['追击队', 'team.archetype.followUp'],
  ['DoT队', 'team.archetype.dot'],
  ['DoT 队', 'team.archetype.dot'],
  ['召唤队', 'team.archetype.summon'],
  ['高速拉条队', 'team.archetype.fastAdvance'],
  ['双核直伤队', 'team.archetype.dualCarry'],
  ['均衡队', 'team.archetype.balanced'],
]);

const GAP_KEY_BY_ZH = new Map([
  ['超击破可再补虚无挂易伤，放大击破后伤害。', 'team.archetype.gap.superBreak.nihility'],
  ['追击触发频率偏低，可补充追击协同或拉条支援。', 'team.archetype.gap.followUp.frequency'],
  ['DoT 种类偏少，可补持续伤害覆盖与引爆手。', 'team.archetype.gap.dot.coverage'],
  ['生存位较弱，建议补足护盾或治疗，提升容错。', 'team.archetype.gap.sustain.weak'],
  ['战技点较紧张，建议加入更稳定的回点或普攻角色。', 'team.archetype.gap.sp.tight'],
]);

const PATH_EN_BY_ZH = new Map([
  ['毁灭', 'Destruction'],
  ['巡猎', 'Hunt'],
  ['智识', 'Erudition'],
  ['同谐', 'Harmony'],
  ['虚无', 'Nihility'],
  ['存护', 'Preservation'],
  ['丰饶', 'Abundance'],
  ['记忆', 'Remembrance'],
]);

function translateArchetypeLabel(arch) {
  const raw = arch?.labelZh || arch?.primary || '—';
  if (isZh()) return raw;
  const key = ARCHETYPE_KEY_BY_ZH.get(raw);
  return key ? t(key) : raw;
}

function translateGap(text) {
  if (!text || isZh()) return text;
  const key = GAP_KEY_BY_ZH.get(text);
  return key ? t(key) : text;
}

function displayPath(path) {
  if (isZh() || !path) return path || '—';
  return PATH_EN_BY_ZH.get(path) || path;
}

export function printTeamArchetypeSection(saveData) {
  const teamPets = getTeamPets(saveData.team, saveData.pets);
  if (teamPets.length < 1) return;

  const arch = summarizeTeamArchetype(teamPets, saveData.inventory);
  console.log(chalk.bold.cyan(`\n── ${t('team.archetype.title')} ──`));
  console.log(chalk.yellow(`${t('team.archetype.primary')}：${translateArchetypeLabel(arch)}`));
  for (const h of arch.hint || []) console.log(chalk.gray(`  · ${translateGap(h)}`));
  if (arch.roles?.mainC) {
    const mainCName = getDisplayUnitName(arch.roles.mainC);
    console.log(chalk.gray(`  · ${t('team.archetype.mainC')}：${mainCName}（${displayPath(arch.roles.mainC.path)}）`));
  }
  if (arch.roles?.subC) {
    const subCName = getDisplayUnitName(arch.roles.subC);
    console.log(chalk.gray(`  · ${t('team.archetype.subC')}：${subCName}（${displayPath(arch.roles.subC.path)}）`));
  }
  if (arch.roles?.support) {
    const supportName = getDisplayUnitName(arch.roles.support);
    console.log(chalk.gray(`  · ${t('team.archetype.support')}：${supportName}`));
  }
  if (arch.roles?.sustain) {
    const sustainName = getDisplayUnitName(arch.roles.sustain);
    console.log(chalk.gray(`  · ${t('team.archetype.sustain')}：${sustainName}`));
  }
  console.log(chalk.gray(`  · ${t('team.archetype.sp')}：${arch.spOutlook?.label} — ${arch.spOutlook?.detail}`));
  console.log(chalk.gray(`  · ${t('team.archetype.speedAxis')}：${arch.speedAxis?.label} — ${arch.speedAxis?.detail}`));
  for (const g of arch.gaps || []) console.log(chalk.yellow(`  · ${t('team.archetype.gap')}：${translateGap(g)}`));
  for (const s of arch.substitutes || []) console.log(chalk.cyan(`  · ${t('team.archetype.substitute')}：${s}`));
  for (const l of arch.lcHints || []) console.log(chalk.gray(`  · ${l}`));
}

export function printTeamArchetypeBossHint(saveData) {
  const teamPets = getTeamPets(saveData.team, saveData.pets);
  if (teamPets.length < 2) return;
  const arch = summarizeTeamArchetype(teamPets, saveData.inventory);
  const mainCName = arch.roles?.mainC ? getDisplayUnitName(arch.roles.mainC) : '—';
  console.log(chalk.magenta(`\n${t('team.archetype.bossHint', { label: translateArchetypeLabel(arch), mainC: mainCName })}`));
  if ((arch.gaps || []).length) {
    console.log(chalk.gray(`  ${t('team.archetype.gapHint', { gap: translateGap(arch.gaps[0]) })}`));
  }
}
