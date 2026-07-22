/**
 * 当前编队名称（与预设名区分）：查看 / 修改，写入存档 team.name
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import {
  DEFAULT_TEAM_NAME,
  TEAM_NAME_MAX_LEN,
  setTeamName,
} from '../../services/TeamService.js';
import { printSuccess } from '../display.js';

export function getTeamDisplayName(saveData) {
  const n = saveData.team?.name;
  return typeof n === 'string' && n.trim()
    ? n.trim().slice(0, TEAM_NAME_MAX_LEN)
    : DEFAULT_TEAM_NAME;
}

export async function promptTeamNameEdit(saveData) {
  const current = getTeamDisplayName(saveData);
  console.log(chalk.gray(`\n当前队伍名称：${chalk.cyan(current)}`));
  const { name } = await inquirer.prompt([{
    type: 'input',
    name: 'name',
    message: '新的队伍名称（留空则保持）：',
    default: current,
  }]);
  const trimmed = String(name ?? '').trim().slice(0, TEAM_NAME_MAX_LEN);
  if (!trimmed || trimmed === current) {
    console.log(chalk.gray('名称未变更'));
    return saveData;
  }
  const team = setTeamName(saveData.team, trimmed);
  printSuccess(`队伍名称已设为「${getTeamDisplayName({ team })}」`);
  return { ...saveData, team };
}
