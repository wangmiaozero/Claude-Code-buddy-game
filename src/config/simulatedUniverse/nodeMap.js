/**
 * 模拟宇宙 — 节点地图生成 & 节点类型
 */
import { pickRandom } from '../../utils/random.js';

export const NODE_TYPES = {
  BATTLE: 'battle',
  ELITE: 'elite',
  EVENT: 'event',
  REST: 'rest',
  TRADE: 'trade',
  BOSS: 'boss',
};

const N = NODE_TYPES;

/** 节点类型元数据 */
export const NODE_META = {
  [N.BATTLE]:  { label: '⚔️  战斗', desc: '遭遇敌人' },
  [N.ELITE]:   { label: '💀 精英', desc: '强力精英敌人，奖励丰厚' },
  [N.EVENT]:   { label: '❓ 事件', desc: '随机事件，做出选择' },
  [N.REST]:    { label: '🏕️  休整', desc: '恢复、强化、调整' },
  [N.TRADE]:   { label: '🏪 交易', desc: '购买祝福、奇物、恢复品' },
  [N.BOSS]:    { label: '👹 首领', desc: '世界 Boss，通关关键' },
};

/**
 * 世界模板：3 个世界，每个世界有固定节点结构
 * 玩家在每个世界内按顺序推进
 */
const WORLD_TEMPLATES = [
  // 世界 1：入门
  {
    name: '第一世界',
    nodes: [N.BATTLE, N.EVENT, N.BATTLE, N.REST],
  },
  // 世界 2：深入
  {
    name: '第二世界',
    nodes: [N.BATTLE, N.ELITE, N.EVENT, N.TRADE, N.BATTLE],
  },
  // 世界 3：终局
  {
    name: '第三世界',
    nodes: [N.BATTLE, N.ELITE, N.REST, N.TRADE, N.BOSS],
  },
];

/**
 * 生成一次完整 run 的节点地图
 * @param {Object} options - { extraNodePerWorld: number }
 * @returns {{ worlds: Array<{ name, nodes: Array<{ type, index, worldIndex }> }> }}
 */
export function generateNodeMap(options = {}) {
  const extra = options.extraNodePerWorld || 0;
  const worlds = WORLD_TEMPLATES.map((tmpl, wi) => {
    const baseNodes = [...tmpl.nodes];
    // 奇物"星图碎片"可额外插入节点
    for (let i = 0; i < extra; i++) {
      const extraType = pickRandom([N.BATTLE, N.EVENT, N.TRADE]);
      const insertIdx = Math.max(1, Math.floor(Math.random() * (baseNodes.length - 1)));
      baseNodes.splice(insertIdx, 0, extraType);
    }
    return {
      name: tmpl.name,
      worldIndex: wi,
      nodes: baseNodes.map((type, ni) => ({
        type,
        index: ni,
        worldIndex: wi,
        completed: false,
      })),
    };
  });
  return { worlds };
}

/** 获取当前待处理节点 */
export function getCurrentNode(nodeMap) {
  for (const world of nodeMap.worlds) {
    for (const node of world.nodes) {
      if (!node.completed) return { world, node };
    }
  }
  return null; // 全部完成
}

/** 标记节点完成 */
export function markNodeCompleted(nodeMap, worldIndex, nodeIndex) {
  const world = nodeMap.worlds[worldIndex];
  if (world && world.nodes[nodeIndex]) {
    world.nodes[nodeIndex].completed = true;
  }
  return nodeMap;
}

/** 计算总节点数和已完成数 */
export function getProgress(nodeMap) {
  let total = 0, done = 0;
  for (const w of nodeMap.worlds) {
    for (const n of w.nodes) {
      total++;
      if (n.completed) done++;
    }
  }
  return { total, done };
}
