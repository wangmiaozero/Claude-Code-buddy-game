/**
 * 模拟宇宙 — 事件定义
 * 每个事件有 2-3 个选项，每个选项有奖励/代价
 */

export const SU_EVENTS = [
  {
    id: 'evt_wanderer',
    name: '流浪旅者',
    desc: '你在路边遇到一位疲惫的旅者，他向你求助。',
    choices: [
      { label: '给予食物', cost: { gold: 50 }, reward: { blessing: 'random_normal' }, text: '旅者感激地分享了一个祝福。' },
      { label: '交换情报', cost: null, reward: { curio: 'random' }, text: '旅者给了你一件奇物作为回报。' },
      { label: '无视离开', cost: null, reward: null, text: '你继续前行。' },
    ],
  },
  {
    id: 'evt_treasure',
    name: '神秘宝箱',
    desc: '一个散发微光的宝箱出现在前方。',
    choices: [
      { label: '直接打开', cost: null, reward: { gold: 120, blessing: 'random_normal' }, text: '宝箱中有金币和一个祝福！' },
      { label: '谨慎检查', cost: null, reward: { curio: 'random' }, text: '你发现了一件隐藏的奇物。' },
      { label: '强行撬锁', cost: { hpPct: 0.15 }, reward: { gold: 300, blessing: 'random_rare' }, text: '付出代价后获得了丰厚奖励！' },
    ],
  },
  {
    id: 'evt_merchant',
    name: '星际商人',
    desc: '一位来自远方的商人向你展示他的货物。',
    choices: [
      { label: '购买祝福', cost: { gold: 200 }, reward: { blessing: 'random_rare' }, text: '你获得了一个稀有祝福。' },
      { label: '购买奇物', cost: { gold: 150 }, reward: { curio: 'random' }, text: '你获得了一件奇物。' },
      { label: '讨价还价', cost: null, reward: { gold: 80 }, text: '商人给了你一些折扣金币。' },
    ],
  },
  {
    id: 'evt_shrine',
    name: '命途神龛',
    desc: '一座古老的神龛矗立在此，散发着命途之力。',
    choices: [
      { label: '祈祷', cost: null, reward: { blessing: 'path_normal' }, text: '你获得了当前命途的祝福。' },
      { label: '献祭金币', cost: { gold: 300 }, reward: { blessing: 'path_rare' }, text: '神龛回应了你的虔诚，赐予稀有祝福。' },
      { label: '触碰神龛', cost: { hpPct: 0.10 }, reward: { blessing: 'path_core' }, text: '强大的力量涌入体内！获得核心祝福！' },
    ],
  },
  {
    id: 'evt_anomaly',
    name: '时空裂隙',
    desc: '空间出现了不稳定的裂隙，能量在其中涌动。',
    choices: [
      { label: '吸收能量', cost: null, reward: { energy: 30 }, text: '全队恢复了能量。' },
      { label: '探索裂隙', cost: { hpPct: 0.20 }, reward: { blessing: 'random_rare', curio: 'random' }, text: '冒险获得了丰厚回报！' },
      { label: '封闭裂隙', cost: null, reward: { gold: 100 }, text: '裂隙消失，留下一些金币。' },
    ],
  },
  {
    id: 'evt_echo',
    name: '记忆回声',
    desc: '你听到了来自过去的声音，似乎在指引方向。',
    choices: [
      { label: '跟随声音', cost: null, reward: { blessing: 'random_normal' }, text: '声音引导你找到了一个祝福。' },
      { label: '抗拒回声', cost: null, reward: { curio: 'random' }, text: '你的意志力获得了奖励。' },
    ],
  },
  {
    id: 'evt_gamble',
    name: '命运赌局',
    desc: '一个神秘的赌徒邀请你参加一场赌局。',
    choices: [
      { label: '下注 200 金', cost: { gold: 200 }, reward: { gamble: { win: { gold: 500, blessing: 'random_rare' }, lose: null, winRate: 0.5 } }, text: '赌局开始。' },
      { label: '下注 100 金', cost: { gold: 100 }, reward: { gamble: { win: { gold: 250 }, lose: null, winRate: 0.6 } }, text: '小赌怡情。' },
      { label: '拒绝', cost: null, reward: null, text: '你明智地离开了。' },
    ],
  },
  {
    id: 'evt_forge',
    name: '星辰锻炉',
    desc: '一座燃烧着星火的锻炉，可以强化你的力量。',
    choices: [
      { label: '强化攻击', cost: { gold: 150 }, reward: { tempBuff: { atkPct: 0.15, duration: 'run' } }, text: '本次探索攻击力永久提升 15%。' },
      { label: '强化防御', cost: { gold: 150 }, reward: { tempBuff: { defPct: 0.15, duration: 'run' } }, text: '本次探索防御力永久提升 15%。' },
      { label: '强化速度', cost: { gold: 150 }, reward: { tempBuff: { spdPct: 0.10, duration: 'run' } }, text: '本次探索速度永久提升 10%。' },
    ],
  },
  // ── v1.0.60 新增事件 ────────────────────────────────────────
  {
    id: 'evt_starlight_auction', name: '星光拍卖',
    desc: '飘浮的拍卖台上陈列着被星尘包裹的收藏品，一次只能选择一件。',
    choices: [
      { label: '竞拍祝福盒', cost: { gold: 220 }, reward: { blessing: 'path_rare' }, text: '你从箱底取出了一枚印着命途纹章的祝福符。' },
      { label: '竞拍奇物', cost: { gold: 180 }, reward: { curio: 'random' }, text: '奇物在掌心泛起星辉。' },
      { label: '竞拍资源袋', cost: { gold: 80 }, reward: { gold: 260 }, text: '你拆开资源袋，金币哗啦滚落。' },
    ],
  },
  {
    id: 'evt_ancestor_trial', name: '先祖试炼',
    desc: '先祖之影伫立于雾中，要求你以代价换取传承之力。',
    choices: [
      { label: '承受冲击（20% HP）', cost: { hpPct: 0.20 }, reward: { blessing: 'path_core' }, text: '疼痛让你看清命途脉络，获得核心祝福。' },
      { label: '献上金币（300 金）', cost: { gold: 300 }, reward: { blessing: 'path_rare' }, text: '先祖满意地赐予稀有祝福。' },
      { label: '沉默旁观', cost: null, reward: { tempBuff: { critDmg: 12, duration: 'run' } }, text: '仅从试炼中窥得一丝暴伤感悟。' },
    ],
  },
  {
    id: 'evt_corrupted_fragment', name: '腐朽碎片',
    desc: '一块腐蚀的空间碎片在你面前跳动，似乎隐藏着额外力量。',
    choices: [
      { label: '直接吞噬', cost: { hpPct: 0.25 }, reward: { blessing: 'random_rare', curio: 'random' }, text: '腐蚀能量转化为可观收益！' },
      { label: '谨慎封印（100 金）', cost: { gold: 100 }, reward: { tempBuff: { defPct: 0.12, duration: 'run' } }, text: '你封印了碎片，获得稳定的防御加成。' },
      { label: '转交观测站', cost: null, reward: { gold: 150 }, text: '观测站支付了一小笔奖励金。' },
    ],
  },
  {
    id: 'evt_path_echo', name: '命途残响',
    desc: '命途之门开启的瞬间，残响盘旋着等待回应。',
    choices: [
      { label: '共鸣当前命途', cost: null, reward: { blessing: 'path_normal' }, text: '残响凝成一道与你同路的祝福。' },
      { label: '以气息牵引（15% HP）', cost: { hpPct: 0.15 }, reward: { blessing: 'path_rare' }, text: '你将气息牵入残响，获得稀有祝福。' },
      { label: '记录坐标', cost: null, reward: { tempBuff: { atkPct: 0.08, duration: 'run' } }, text: '坐标化作临时攻击加成。' },
    ],
  },
  {
    id: 'evt_energy_reactor', name: '能量反应堆',
    desc: '一座半毁的反应堆溢出可观能量，但也随时可能过载。',
    choices: [
      { label: '抽取能量', cost: null, reward: { energy: 60 }, text: '全队能量大幅恢复。' },
      { label: '过载启动', cost: { hpPct: 0.18 }, reward: { tempBuff: { atkPct: 0.20, spdPct: 0.10, duration: 'run' } }, text: '过载状态持续到本次探索结束！' },
      { label: '拆解换金', cost: null, reward: { gold: 220 }, text: '变卖核心部件获得可观金币。' },
    ],
  },
  {
    id: 'evt_memory_chapel', name: '记忆礼拜堂',
    desc: '堂中的钟声回荡，似乎可以用记忆换取祝福。',
    choices: [
      { label: '献上战斗记忆（10% HP）', cost: { hpPct: 0.10 }, reward: { blessing: 'random_rare' }, text: '你的伤痕换来了一段新的祝福。' },
      { label: '献上资源记忆（180 金）', cost: { gold: 180 }, reward: { curio: 'random' }, text: '金色记忆在祭坛上凝成奇物。' },
      { label: '祭祀低语', cost: null, reward: { blessing: 'random_normal' }, text: '低语回应你，赠送一个普通祝福。' },
    ],
  },
  {
    id: 'evt_broken_mecha', name: '破损机兵',
    desc: '一台瘫痪的机兵向你伸出机械臂，核心还在闪烁。',
    choices: [
      { label: '修复核心（150 金）', cost: { gold: 150 }, reward: { curio: 'random', tempBuff: { defPct: 0.10, duration: 'run' } }, text: '机兵重启后赠予你一件奇物与防御加成。' },
      { label: '抽取弹药', cost: null, reward: { tempBuff: { critDmg: 18, duration: 'run' } }, text: '弹药化作暴伤加成。' },
      { label: '拆件卖钱', cost: null, reward: { gold: 160 }, text: '机械组件换取金币。' },
    ],
  },
  {
    id: 'evt_banner_whisper', name: '预告位低语',
    desc: '一道模糊身影自跃迁预告位溢出，对你低声私语——「银狼 Lv.999」。',
    choices: [
      { label: '倾听预告', cost: null, reward: { tempBuff: { critRate: 0.05, duration: 'run' } }, text: '你获得了一丝暴击率灵感。' },
      { label: '留下标记（80 金）', cost: { gold: 80 }, reward: { blessing: 'random_normal' }, text: '你在预告位留下标记，收到一个祝福回礼。' },
      { label: '转身离开', cost: null, reward: null, text: '你没有搅动预告位的幻影。' },
    ],
  },
];

/** 随机选一个事件 */
export function pickRandomEvent(excludeIds = []) {
  const pool = SU_EVENTS.filter(e => !excludeIds.includes(e.id));
  if (pool.length === 0) return SU_EVENTS[0];
  return pool[Math.floor(Math.random() * pool.length)];
}

/** 按 id 查事件 */
export function getEventById(id) {
  return SU_EVENTS.find(e => e.id === id) || null;
}
