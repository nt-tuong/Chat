'use strict';

/**
 * Cache Module
 * Chỉ chịu trách nhiệm: LOGIC quyết định hit/miss + gọi storage để lưu/khôi phục
 * Không tự đọc/ghi đĩa trực tiếp — việc đó giao cho CacheStorage (Dependency Injection)
 */

class Cache {
  constructor(storage) {
    this.storage = storage;
  }

  /**
   * Ghép key duy nhất từ tên task + fingerprint
   */
  _keyFor(task, hash) {
    return `${task.name}-${hash}`;
  }

  check(task, hash) {
    return this.storage.has(this._keyFor(task, hash));
  }

  restore(task, hash) {
    this.storage.restore(this._keyFor(task, hash), task.outputDir);
  }

  save(task, hash) {
    this.storage.save(this._keyFor(task, hash), task.outputDir);
  }
}

module.exports = { Cache };
