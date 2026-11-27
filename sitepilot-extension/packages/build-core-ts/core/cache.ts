import type { Task } from '../types/task';
import { LocalCacheStorage } from './cache-storage';

/**
 * Cache Module
 * Chỉ chịu trách nhiệm: LOGIC quyết định hit/miss + gọi storage để lưu/khôi phục
 * Không tự đọc/ghi đĩa trực tiếp — việc đó giao cho CacheStorage (Dependency Injection)
 */
export class Cache {
  constructor(private storage: LocalCacheStorage) {}

  /**
   * Ghép key duy nhất từ tên task + fingerprint
   */
  private keyFor(task: Task, hash: string): string {
    return `${task.name}-${hash}`;
  }

  check(task: Task, hash: string): boolean {
    return this.storage.has(this.keyFor(task, hash));
  }

  restore(task: Task, hash: string): void {
    this.storage.restore(this.keyFor(task, hash), task.outputDir);
  }

  save(task: Task, hash: string): void {
    this.storage.save(this.keyFor(task, hash), task.outputDir);
  }
}
