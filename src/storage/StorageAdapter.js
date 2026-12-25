/**
 * 存储适配器抽象接口
 * 未来切换到 SQLite 或服务端 API 时，只需实现此接口
 */

export class StorageAdapter {
  /** 加载存档，返回存档对象；无存档返回 null，读取失败抛出错误。 */
  async load() {
    throw new Error('StorageAdapter.load() not implemented');
  }

  /** 保存存档 */
  async save(data) {
    throw new Error('StorageAdapter.save() not implemented');
  }

  /** 删除存档 */
  async delete() {
    throw new Error('StorageAdapter.delete() not implemented');
  }

  /** 检查存档是否存在 */
  async exists() {
    throw new Error('StorageAdapter.exists() not implemented');
  }
}
