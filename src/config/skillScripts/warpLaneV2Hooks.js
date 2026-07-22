/**
 * 跃迁第二组角色技能脚本（黄泉神谕 / 阮·梅全队增益 / 符玄减防 / 镜流月相）
 */

function allLivingParty(attacker, battleCtx) {
  const pc = battleCtx?._playerCombatants || [];
  const ps = battleCtx?._playerSummons || [];
  return [...pc, ...ps].filter(u => u?.isPlayer && u.currentHp > 0 && !u.untargetable);
}

export const WARP_LANE_V2_SCRIPT_HOOKS = {
  warp_acheron_skill: {
    afterExecute(ctx) {
      const a = ctx.attacker;
      if (!a) return [];
      a.acheronStacks = Math.min(9, (a.acheronStacks || 0) + 1);
      return [`【黄泉】神谕 +1（${a.acheronStacks}/9）`];
    },
  },
  warp_acheron_ultimate: {
    beforeExecute(ctx) {
      const a = ctx.attacker;
      const stacks = a?.acheronStacks || 0;
      if (!a || stacks <= 0) return [];
      a._acheronUltBaseMult = a.warpSkillUltMult ?? 1;
      a.warpSkillUltMult = a._acheronUltBaseMult * (1 + stacks * 0.08);
      return [`【黄泉】残梦×${stacks}，终结技倍率提升`];
    },
    afterExecute(ctx) {
      const a = ctx.attacker;
      if (!a) return [];
      const had = a.acheronStacks || 0;
      a.acheronStacks = 0;
      if (a._acheronUltBaseMult != null) {
        a.warpSkillUltMult = a._acheronUltBaseMult;
        delete a._acheronUltBaseMult;
      }
      return had > 0 ? ['【黄泉】神谕已清空'] : [];
    },
  },
  warp_ruanmei_skill: {
    afterExecute(ctx) {
      const logs = [];
      const allies = allLivingParty(ctx.attacker, ctx.battleCtx);
      for (const u of allies) {
        u.buffs.push({ stat: 'atk', value: 0.06, duration: 2, mode: 'percent' });
      }
      logs.push('【阮·梅】全场攻击 +6%（2 回合）');
      return logs;
    },
  },
  warp_ruanmei_ultimate: {
    afterExecute(ctx) {
      const logs = [];
      const allies = allLivingParty(ctx.attacker, ctx.battleCtx);
      for (const u of allies) {
        u.buffs.push({ stat: 'atk', value: 0.2, duration: 3, mode: 'percent' });
        u.sparkleCritDmgBonus = (u.sparkleCritDmgBonus || 0) + 24;
      }
      logs.push('【阮·梅】全场攻击 +20%、暴伤 +24（3 回合）');
      return logs;
    },
  },
  warp_fuxuan_skill: {
    afterExecute(ctx) {
      const a = ctx.attacker;
      if (!a) return [];
      a.buffs.push({ stat: 'def', value: 0.25, duration: 2, mode: 'percent' });
      return ['【符玄】己身防御 +25%（2 回合）'];
    },
  },
  warp_fuxuan_ultimate: {
    afterExecute(ctx) {
      const logs = [];
      const allies = allLivingParty(ctx.attacker, ctx.battleCtx);
      for (const u of allies) {
        u.buffs.push({ stat: 'def', value: 0.15, duration: 3, mode: 'percent' });
      }
      logs.push('【符玄】全队防御 +15%（3 回合）');
      return logs;
    },
  },
  warp_jingliu_skill: {
    afterExecute(ctx) {
      const a = ctx.attacker;
      if (!a) return [];
      a.jingliuMoon = Math.min(2, (a.jingliuMoon || 0) + 1);
      return [`【镜流】月相 +1（${a.jingliuMoon}/2）`];
    },
  },
  warp_jingliu_ultimate: {
    beforeExecute(ctx) {
      const a = ctx.attacker;
      const stacks = a?.jingliuMoon || 0;
      if (!a || stacks <= 0) return [];
      a._jingliuUltBaseMult = a.warpSkillUltMult ?? 1;
      a.warpSkillUltMult = a._jingliuUltBaseMult * (1 + stacks * 0.12);
      return [`【镜流】转魄月相×${stacks}，终结技强化`];
    },
    afterExecute(ctx) {
      const a = ctx.attacker;
      if (!a) return [];
      const had = a.jingliuMoon || 0;
      a.jingliuMoon = 0;
      if (a._jingliuUltBaseMult != null) {
        a.warpSkillUltMult = a._jingliuUltBaseMult;
        delete a._jingliuUltBaseMult;
      }
      if (had > 0) {
        a.buffs.push({ stat: 'crit', value: 10, duration: 2, mode: 'flat' });
        return ['【镜流】月相耗尽，暴击率 +10%（2 回合）'];
      }
      return [];
    },
  },
};
