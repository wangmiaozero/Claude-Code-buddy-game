/**
 * 技能脚本注册表（按 scriptId 挂载 Hook，主循环只调 skillScriptRuntime）
 *
 * 可选字段：
 * - beforeExecute：扣费/冷却之后、伤害与效果分支之前（可写标记/改 battleCtx）
 * - afterExecute：本技能结算末尾（已有 totalDamage、hadCrit）
 */

import { WARP_LANE_SCRIPT_HOOKS } from './warpLaneHooks.js';
import { WARP_LANE_V2_SCRIPT_HOOKS } from './warpLaneV2Hooks.js';
import { t } from '../../i18n/index.js';

export const SKILL_SCRIPT_HOOKS = {
  ...WARP_LANE_SCRIPT_HOOKS,
  ...WARP_LANE_V2_SCRIPT_HOOKS,
  sample_wind_slash: {
    afterExecute(ctx) {
      const logs = [];
      if ((ctx.totalDamage || 0) > 0 && ctx.skill?.id === 'wind_slash') {
        logs.push(t('battle.script.windSlash', { name: ctx.attacker?.name || '' }));
      }
      return logs;
    },
  },
  enemy_slime_split_script: {
    afterExecute(ctx) {
      const logs = [];
      if (ctx.skill?.id === 'slime_water_blast' && (ctx.totalDamage || 0) > 0) {
        logs.push(t('battle.script.slimeSplash'));
      }
      return logs;
    },
  },
};
