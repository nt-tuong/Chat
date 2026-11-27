import * as fs from 'fs';
import * as path from 'path';
import type { CacheStorage } from '../types/cache';

/**
 * Cache Storage Module
 * Chỉ chịu trách nhiệm: đọc/ghi cache THẬT SỰ trên đĩa
 * Không biết gì về fingerprint, không biết task là gì
 * Sau này muốn đổi sang Redis/S3 (cho CI/CD share cache) chỉ cần viết class khác
 * implement cùng interface CacheStorage này, không cần sửa cache.ts hay scheduler.ts
 */

const CACHE_ROOT = path.resolve(process.cwd(), '.build-cache');

export class LocalCacheStorage implements CacheStorage {
  /**
   * Kiểm tra key đã tồn tại trong cache chưa
   */
  has(key: string): boolean {
    const cachePath = path.join(CACHE_ROOT, key);
    return fs.existsSync(cachePath);
  }

  /**
   * Copy toàn bộ output (sourceDir) vào cache theo key
   */
  save(key: string, sourceDir: string): void {
    const cachePath = path.join(CACHE_ROOT, key);
    const fullSourceDir = path.resolve(process.cwd(), sourceDir);

    if (!fs.existsSync(fullSourceDir)) {
      return;
    }

    fs.rmSync(cachePath, { recursive: true, force: true });
    fs.mkdirSync(cachePath, { recursive: true });
    copyRecursive(fullSourceDir, cachePath);
  }

  /**
   * Copy output đã lưu trong cache ra targetDir (khôi phục lại kết quả build)
   */
  restore(key: string, targetDir: string): void {
    const cachePath = path.join(CACHE_ROOT, key);
    const fullTargetDir = path.resolve(process.cwd(), targetDir);

    fs.rmSync(fullTargetDir, { recursive: true, force: true });
    fs.mkdirSync(fullTargetDir, { recursive: true });
    copyRecursive(cachePath, fullTargetDir);
  }
}

/**
 * Copy đệ quy toàn bộ file/thư mục từ src sang dest
 */
function copyRecursive(src: string, dest: string): void {
  const entries = fs.readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      fs.mkdirSync(destPath, { recursive: true });
      copyRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}
