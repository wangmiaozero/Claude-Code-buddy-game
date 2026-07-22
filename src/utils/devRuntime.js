/**
 * 区分源码开发与 dist 产物：dev 种子 / 测试注入仅在源码入口生效。
 */

/**
 * Node 下 `import.meta.url` 指向当前模块文件；从 `dist/pet-game.js` 运行时路径含 `/dist/`，返回 false。
 * 若将来改打包入口或目录名，请同步此判断。
 */
export function isDevSeedRuntimeAllowed() {
  try {
    return typeof import.meta.url === 'string' && !import.meta.url.includes('/dist/');
  } catch {
    return false;
  }
}
