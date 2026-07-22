/**
 * 角色模板：命途 / 星魂 / 行迹大节点（数据驱动，宠物 species 可引用）
 */

export const CHARACTER_TEMPLATES = {
  memory_striker: {
    id: 'memory_striker',
    path: 'remembrance',
    /** 星魂 0-6，0 占位；解锁后效果叠加进战斗 */
    eidolon: [
      null,
      { atkPct: 0.04, desc: '星魂1：攻击力+4%' },
      { spawnMemoryEcho: true, desc: '星魂2：战斗开始召唤忆灵（独立行动）' },
      { effectHitFlat: 8, desc: '星魂3：效果命中+8' },
    ],
    traceMajor: {
      mem_spiral: { atkPct: 0.06, minLevel: 40, desc: '行迹大节点·忆 spiral：攻击+6%（需 Lv.40）' },
    },
    extraTalent: {
      mem_echo_link: { spdFlat: 4, desc: '额外天赋·忆质共鸣：速度+4' },
    },
  },
  pet_default: {
    id: 'pet_default',
    path: null,
    eidolon: [],
    traceMajor: {},
    extraTalent: {},
  },
  char_jing_yuan: {
    id: 'char_jing_yuan',
    path: 'erudition',
    /** Lv.80 跃迁行迹面板（与构筑推荐关键词供分析识别） */
    warpTrace: { critRatePct: 0.12, atkPct: 0.28, defPct: 0.125 },
    warpBuildHint: '定位：雷智识追加；套装：grand_duke×4+saltsato×2；主词条：攻击衣/攻击鞋/雷伤球/攻击绳；面板：暴击80+/暴伤180+/攻击3200+；协同：花火/知更鸟',
    eidolon: [
      null,
      { atkPct: 0.04, desc: '星魂1：攻击力+4%' },
      { critDmgPct: 0.12, desc: '星魂2：暴伤+12%' },
      { spdFlat: 4, desc: '星魂3：速度+4' },
      { atkPct: 0.06, desc: '星魂4：攻击力+6%' },
      { elemDmgPct: 0.08, desc: '星魂5：元素增伤+8%' },
      { atkPct: 0.1, desc: '星魂6：攻击力+10%' },
    ],
    traceMajor: {},
    extraTalent: {},
  },
  char_sparkle: {
    id: 'char_sparkle',
    path: 'harmony',
    warpTrace: { critDmgPct: 0.24, hpPct: 0.28, effectResFlat: 10 },
    warpBuildHint: '定位：量子同谐拉条；套装：messenger×4+keel×2；面板：速度160+/暴伤220%+；协同：景元',
    eidolon: [
      null,
      { hpPct: 0.04, desc: '星魂1：生命+4%' },
      { effectHitFlat: 6, desc: '星魂2：效果命中+6' },
      { spdFlat: 5, desc: '星魂3：速度+5' },
      { atkPct: 0.05, desc: '星魂4：攻击+5%' },
      { critRatePct: 0.06, desc: '星魂5：暴击+6%' },
      { atkPct: 0.08, desc: '星魂6：攻击+8%' },
    ],
    traceMajor: {},
    extraTalent: {},
  },
  char_robin: {
    id: 'char_robin',
    path: 'harmony',
    warpTrace: { atkPct: 0.28, hpPct: 0.18, spdFlat: 5 },
    warpBuildHint: '定位：物理同谐协奏；套装：musketeer×2+grand_duke×2+wakewalker×2；面板：攻击4000+/速度120；协同：景元/花火',
    eidolon: [
      null,
      { atkPct: 0.04, desc: '星魂1：攻击+4%' },
      { hpPct: 0.05, desc: '星魂2：生命+5%' },
      { spdFlat: 4, desc: '星魂3：速度+4' },
      { critDmgPct: 0.1, desc: '星魂4：暴伤+10%' },
      { elemDmgPct: 0.06, desc: '星魂5：元素增伤+6%' },
      { atkPct: 0.1, desc: '星魂6：攻击+10%' },
    ],
    traceMajor: {},
    extraTalent: {},
  },
  char_aventurine: {
    id: 'char_aventurine',
    path: 'preservation',
    warpTrace: { defPct: 0.35, elemDmgPct: 0.144, effectResFlat: 10 },
    warpBuildHint: '定位：虚数存护；套装：knight×4+saltsato×2；面板：防御4000+/暴伤150%；协同：知更鸟',
    eidolon: [
      null,
      { defPct: 0.06, desc: '星魂1：防御+6%' },
      { hpPct: 0.06, desc: '星魂2：生命+6%' },
      { effectResFlat: 8, desc: '星魂3：效果抵抗+8' },
      { defPct: 0.08, desc: '星魂4：防御+8%' },
      { shieldPct: 0.1, desc: '星魂5：护盾效能+10%' },
      { defPct: 0.12, desc: '星魂6：防御+12%' },
    ],
    traceMajor: {},
    extraTalent: {},
  },
  char_acheron: {
    id: 'char_acheron',
    path: 'hunt',
    warpTrace: { critRatePct: 0.1, atkPct: 0.28, elemDmgPct: 0.12 },
    warpBuildHint: '定位：雷巡猎直伤；套装：grand_duke×4+saltsato×2；位面：太空封印站+萨尔索图；主词条：暴伤衣/速度鞋/雷伤球/攻击绳；面板：暴率70+/暴伤200+；专武：行于流逝的岸；协同：阮·梅/同谐',
    eidolon: [null, { atkPct: 0.04, desc: '星魂1：攻击+4%' }, { critDmgPct: 0.12, desc: '星魂2：暴伤+12%' }],
    traceMajor: {},
    extraTalent: {},
  },
  char_ruan_mei: {
    id: 'char_ruan_mei',
    path: 'harmony',
    warpTrace: { spdFlat: 5, hpPct: 0.12, atkPct: 0.08 },
    warpBuildHint: '定位：同谐击破辅；套装：messenger×4+keel×2；位面：翁瓦克+折断的龙骨；主词条：生命衣/速度鞋/生命球/充能绳；面板：速度160+/击破特攻高；专武：镜中故我；协同：黄泉/直伤队',
    eidolon: [null, { hpPct: 0.05, desc: '星魂1：生命+5%' }, { spdFlat: 4, desc: '星魂2：速度+4' }],
    traceMajor: {},
    extraTalent: {},
  },
  char_fu_xuan: {
    id: 'char_fu_xuan',
    path: 'preservation',
    warpTrace: { hpPct: 0.2, defPct: 0.22, effectResFlat: 12 },
    warpBuildHint: '定位：量子存护；套装：knight×4+keel×2；位面：贝洛伯格+龙骨；主词条：生命衣/生命鞋/生命球/充能绳；面板：生命高/效果抵抗；专武：她已闭上双眼；协同：任意输出',
    eidolon: [null, { defPct: 0.06, desc: '星魂1：防御+6%' }, { hpPct: 0.06, desc: '星魂2：生命+6%' }],
    traceMajor: {},
    extraTalent: {},
  },
  char_jingliu: {
    id: 'char_jingliu',
    path: 'destruction',
    warpTrace: { atkPct: 0.3, critDmgPct: 0.2, elemDmgPct: 0.1 },
    warpBuildHint: '定位：冰毁灭爆发；套装：crit_set×4+grand_duke×2 或 musketeer×4；位面：萨尔索图+太空站；主词条：暴伤衣/速度鞋/冰伤球/攻击绳；面板：暴率70+/暴伤220+；专武：此身为剑；协同：阮·梅',
    eidolon: [null, { atkPct: 0.05, desc: '星魂1：攻击+5%' }, { critDmgPct: 0.1, desc: '星魂2：暴伤+10%' }],
    traceMajor: {},
    extraTalent: {},
  },
};

export function getCharacterTemplate(id) {
  return CHARACTER_TEMPLATES[id] || CHARACTER_TEMPLATES.pet_default;
}
