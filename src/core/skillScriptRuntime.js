/**
 * 技能脚本运行时：技能配置 `scriptId` → 注册表 Hook（普攻/战技/终结技/追击/反击等同走 executeSkill）
 */

import { SKILL_SCRIPT_HOOKS } from '../config/skillScripts/register.js';

export function runSkillScriptBefore(skill, ctx) {
  if (!skill?.scriptId) return [];
  const hook = SKILL_SCRIPT_HOOKS[skill.scriptId];
  if (!hook?.beforeExecute) return [];
  return hook.beforeExecute(ctx) || [];
}

export function runSkillScriptAfter(skill, ctx) {
  if (!skill?.scriptId) return [];
  const hook = SKILL_SCRIPT_HOOKS[skill.scriptId];
  if (!hook?.afterExecute) return [];
  return hook.afterExecute(ctx) || [];
}
