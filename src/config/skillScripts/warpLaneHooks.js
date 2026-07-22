/**
 * 跃迁首批角色技能脚本（景元神君 / 花火拉条 / 知更鸟协奏 / 砂金护盾）
 */

import { applyActionForward } from '../../core/battleActionTimeline.js';
import { addSp, getSp, getMaxSp } from '../../core/battleResourceContext.js';
import { t } from '../../i18n/index.js';

function aliveAllies(attacker, battleCtx) {
  const pc = battleCtx?._playerCombatants || [];
  const ps = battleCtx?._playerSummons || [];
  return [...pc, ...ps].filter(u => u?.isPlayer && u.currentHp > 0 && u !== attacker && !u.untargetable);
}

/** HSR 神君段数上限 10（超过截断） */
export const JING_LORD_MAX_SEGMENTS = 10;
function addJingLordSegments(jl, delta) {
  if (!jl) return 0;
  const before = jl.segments || 0;
  jl.segments = Math.min(JING_LORD_MAX_SEGMENTS, before + delta);
  return jl.segments - before;
}

export const WARP_LANE_SCRIPT_HOOKS = {
  warp_jing_skill: {
    afterExecute(ctx) {
      const logs = [];
      const jl = ctx.battleCtx?.jingLord;
      if (jl) {
        const actual = addJingLordSegments(jl, 2);
        logs.push(t('battle.hook.jingLordStacks', { gain: actual, cur: jl.segments, max: JING_LORD_MAX_SEGMENTS }));
      }
      if (ctx.hadCrit && ctx.attacker?.speciesId === 'warp_jingyuan') {
        ctx.attacker.buffs.push({ stat: 'crit', value: 10, duration: 1, mode: 'flat' });
        logs.push(t('battle.hook.jingCritBoost'));
      }
      return logs;
    },
  },
  warp_jing_ultimate: {
    afterExecute(ctx) {
      const logs = [];
      const jl = ctx.battleCtx?.jingLord;
      if (jl) {
        const actual = addJingLordSegments(jl, 3);
        logs.push(t('battle.hook.jingLordStacks', { gain: actual, cur: jl.segments, max: JING_LORD_MAX_SEGMENTS }));
      }
      const eff = ctx.attacker?.lightConeEffects?.find(e => e.type === 'warp_dawn' && e.dreamStack);
      if (eff) logs.push(t('battle.hook.dawnDream'));
      return logs;
    },
  },
  warp_sparkle_skill: {
    beforeExecute(ctx) {
      const logs = [];
      const ally = ctx.defender;
      if (!ally || ally === ctx.attacker) return logs;
      applyActionForward(ally, 0.5, logs);
      const bonus = Math.floor((ctx.attacker?.critDmg || 150) * 0.45 + 45);
      ally.sparkleCritDmgBonus = (ally.sparkleCritDmgBonus || 0) + bonus;
      logs.push(t('battle.hook.sparkleAssist', { name: ally.name, bonus }));
      return logs;
    },
  },
  warp_sparkle_ultimate: {
    afterExecute(ctx) {
      const logs = [];
      const battleCtx = ctx.battleCtx;
      const allies = [ctx.attacker, ...aliveAllies(ctx.attacker, battleCtx)];
      // 独角戏：全队攻击 +45%（HSR Lv.12 约 44%），暴伤 +24%（花火传递的暴伤加成），2 回合
      for (const u of allies) {
        if (u?.currentHp > 0) {
          u.buffs.push({ stat: 'atk', value: 0.45, duration: 2, mode: 'percent' });
          u.sparkleCritDmgBonus = (u.sparkleCritDmgBonus || 0) + 24;
        }
      }
      logs.push(t('battle.hook.sparkleUlt'));
      // HSR：施放终结技为我方补充 4 点战技点（命座 E6 可达 4+2=6）。用户要求 6。
      if (battleCtx && ctx.attacker?.isPlayer) {
        const before = getSp(ctx.attacker, battleCtx);
        addSp(ctx.attacker, battleCtx, 6);
        const gained = getSp(ctx.attacker, battleCtx) - before;
        logs.push(t('battle.hook.sparkleSp', { gained, cur: getSp(ctx.attacker, battleCtx), max: getMaxSp(ctx.attacker, battleCtx) }));
      }
      return logs;
    },
  },
  warp_robin_skill: {
    afterExecute(ctx) {
      if ((ctx.totalDamage || 0) > 0) {
        return [t('battle.hook.robinNight', { dmg: ctx.totalDamage })];
      }
      return [];
    },
  },
  warp_robin_ultimate: {
    afterExecute(ctx) {
      const logs = [];
      const atk = ctx.attacker?.atk || 0;
      const bonus = Math.floor(atk * 0.228 + 200);
      const pool = [...(ctx.battleCtx?._playerCombatants || []), ...(ctx.battleCtx?._playerSummons || [])]
        .filter(u => u?.isPlayer && u.currentHp > 0);
      // 千音迭奏：协奏 3 回合——全队前进 100%、攻击大幅提升、额外暴伤、造伤加成
      for (const u of pool) {
        applyActionForward(u, 1.0, logs);
        u.buffs.push({ stat: 'atk', value: bonus, duration: 3, mode: 'flat' });
        u.buffs.push({ stat: 'atk', value: 0.30, duration: 3, mode: 'percent' });
        u.sparkleCritDmgBonus = (u.sparkleCritDmgBonus || 0) + 40;
      }
      logs.push(t('battle.hook.robinUlt', { bonus }));
      return logs;
    },
  },
  warp_aventurine_skill: {
    afterExecute(ctx) {
      const logs = [];
      const pool = [...(ctx.battleCtx?._playerCombatants || []), ...(ctx.battleCtx?._playerSummons || [])]
        .filter(u => u?.isPlayer && u.currentHp > 0 && !u.untargetable);
      const a = ctx.attacker;
      let total = 0;
      for (const u of pool) {
        // 盾值：ATK*40% + DEF*90% + 180（HSR 数值梯度）
        const sh = Math.max(1, Math.floor((a?.atk || 0) * 0.40 + (a?.def || 0) * 0.90 + 180));
        u.shield = (u.shield || 0) + sh;
        u.aventurineResistAura = 3;
        total += sh;
      }
      if (pool.length) logs.push(t('battle.hook.avenShield', { total }));
      return logs;
    },
  },
  warp_aventurine_ultimate: {
    afterExecute(ctx) {
      const logs = [];
      const def = ctx.defender;
      if (def && !def.isPlayer) {
        def.aventurineFortuneMark = { turns: 2, vulnPct: 0.12 };
        logs.push(t('battle.hook.avenMark', { name: def.name }));
      }
      const pool = [...(ctx.battleCtx?._playerCombatants || [])].filter(u => u?.currentHp > 0 && !u.untargetable);
      const a = ctx.attacker;
      let total = 0;
      for (const u of pool) {
        // 终结技叠盾：DEF*50% + 150
        const sh = Math.max(1, Math.floor((a?.def || 0) * 0.50 + 150));
        u.shield = (u.shield || 0) + sh;
        total += sh;
      }
      if (pool.length) logs.push(t('battle.hook.avenFollowShield', { total }));
      return logs;
    },
  },
  warp_lord_strike: {
    afterExecute(ctx) {
      const jl = ctx.battleCtx?.jingLord;
      if (jl) {
        const consumed = jl.segments || 0;
        jl.segments = 0;
        return [t('battle.hook.lordStrike', { used: consumed, max: JING_LORD_MAX_SEGMENTS })];
      }
      return [];
    },
  },
};
