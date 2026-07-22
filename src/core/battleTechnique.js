/**
 * 秘技 / 战前技应用（与 battleResourceContext 共用 SP 池）
 * 与技能脚本：当前未走 `scriptId`；若需与 `SKILL_SCRIPT_HOOKS` 统一，可在单条
 * `TECHNIQUES[id]` 增加 `scriptId` 并在本函数内调用 `skillScriptRuntime`（后续扩展）。
 */

import { TECHNIQUES } from '../config/techniques.config.js';
import { applyActionDelay } from './battleActionTimeline.js';
import { addSp } from './battleResourceContext.js';
import { addEnergy, ensureCombatantEnergy } from './battleSpEnergy.js';
import { getWarpTechniqueCallout } from '../config/warp/ultimateCallouts.js';
import { t } from '../i18n/index.js';

export function applyBattleTechnique(playerCombatants, enemyFrontline, techniqueId, battleCtx, logs) {
  const tech = TECHNIQUES[techniqueId];
  if (!tech || !battleCtx) return;

  const callout = getWarpTechniqueCallout(playerCombatants);
  if (callout) logs.push(callout);
  const dn = t(`technique.${tech.id}.name`);
  const dd = t(`technique.${tech.id}.desc`);
  logs.push(t('battle.log.techniqueMain', { name: dn, desc: dd }));

  switch (tech.apply) {
    case 'player_sp': {
      const p = playerCombatants[0];
      if (p) addSp(p, battleCtx, tech.value ?? 0);
      logs.push(t('battle.log.techniqueSp', { cur: battleCtx.playerSp, max: battleCtx.maxPlayerSp }));
      break;
    }
    case 'ally_energy':
      for (const u of playerCombatants) {
        ensureCombatantEnergy(u);
        addEnergy(u, tech.value ?? 0);
      }
      logs.push(t('battle.log.techniqueEnergy'));
      break;
    case 'enemy_delay':
      for (const e of enemyFrontline) {
        if (e.currentHp > 0) applyActionDelay(e, tech.ratio ?? 0.1, logs);
      }
      break;
    case 'enemy_toughness':
      for (const e of enemyFrontline) {
        if (e.currentHp <= 0 || !e.maxToughness) continue;
        const cut = Math.max(1, Math.floor(e.maxToughness * (tech.ratio ?? 0.1)));
        const prev = e.toughness;
        e.toughness = Math.max(0, prev - cut);
        logs.push(t('battle.log.techniqueTough', { ename: e.name, prev, cur: e.toughness, max: e.maxToughness }));
      }
      break;
    default:
      break;
  }
}
