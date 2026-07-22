/**
 * 系统邮件（v1.0.48 开服福利；仅新档 mailbox.claimed 控制领取次数）
 */
export const SYSTEM_MAILS = [
  {
    id: 'launch_v1048_warppack',
    title: '开服赠礼',
    subtitle: '星琼 ×16000 · 四角色遗器与限定光锥',
    content: '欢迎来到「重开」后的版本。请领取本邮件内资源：星琼、四套「跃迁」限定角色推荐遗器套装（+0）、以及四把限定光锥（叠影 1）。每账号仅可领取一次。',
    rewards: { crystals: 16000 },
    itemRewards: {
      relicBundles: [
        { relicSetId: 'grand_duke', relicStars: 5 },
        { relicSetId: 'messenger', relicStars: 5 },
        { relicSetId: 'keel', relicStars: 5 },
        { relicSetId: 'knight', relicStars: 5 },
      ],
      lightConeGrants: [
        { templateId: 'warp_lc_dawn', superimposition: 1 },
        { templateId: 'warp_lc_game', superimposition: 1 },
        { templateId: 'warp_lc_night', superimposition: 1 },
        { templateId: 'warp_lc_fate', superimposition: 1 },
      ],
    },
    sentAt: '2026-04-18 12:00',
  },
  {
    id: 'compensation_v1056_crystals_1600',
    title: '全服补偿·星琼 ×1600',
    subtitle: 'v1.0.56 HSR 联动大更新 · 全服补偿',
    content: 'v1.0.56 版本带来景元神君 AoE、花火战技点、知更鸟协奏、砂金护盾强化，以及 10 只 HSR 联动野怪与 10 个 HSR 联动 Boss。为感谢各位旅行者的耐心，特发放星琼 ×1600 作为全服补偿。每账号仅可领取一次。',
    rewards: { crystals: 1600 },
    sentAt: '2026-04-20 10:00',
  },
  {
    id: 'compensation_v1059_crystals_1600',
    title: '全服补偿·星琼 ×1600',
    subtitle: 'v1.0.59 装备与交互修正 · 全服补偿',
    content: 'v1.0.59 修复了遗器选择列表占用提示、宠物/角色管理中的遗器强化范围、部分套装缺失的四件效果，以及多项装备交互体验问题。为感谢各位旅行者的反馈，特发放星琼 ×1600 作为全服补偿。每账号仅可领取一次。',
    rewards: { crystals: 1600 },
    sentAt: '2026-04-21 12:00',
  },
  {
    id: 'compensation_v1065_crystals_3200',
    title: '全服补偿·星琼 ×3200',
    subtitle: 'v1.0.65 战报与联动表现优化 · 全服补偿',
    content: 'v1.0.65 优化了联动角色专属终结技战报、时间轴术语可读性，并继续统一《崩坏：星穹铁道》联动角色的表现层体验。为感谢各位旅行者的反馈，特发放星琼 ×3200 作为全服补偿。每账号仅可领取一次。',
    rewards: { crystals: 3200 },
    sentAt: '2026-04-22 12:00',
  },
];
