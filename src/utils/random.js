/**
 * 随机工具函数
 */

/** 返回 [min, max] 之间的随机整数 */
export function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** 返回 [0, 1) 之间的随机浮点数 */
export function rand() {
  return Math.random();
}

/** 按权重随机选取，weights 是与 items 等长的数字数组 */
export function weightedRandom(items, weights) {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

/** 从数组中随机取一个元素 */
export function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** 从数组中随机取 n 个不重复元素 */
export function pickRandomN(arr, n) {
  const copy = [...arr];
  const result = [];
  for (let i = 0; i < Math.min(n, copy.length); i++) {
    const idx = Math.floor(Math.random() * (copy.length - i));
    result.push(copy[idx]);
    copy[idx] = copy[copy.length - 1 - i];
  }
  return result;
}

/** 概率判断，p 为 0~1 的概率值 */
export function chance(p) {
  return Math.random() < p;
}
