/**
 * Interface cho nơi lưu trữ cache thật sự (local disk, Redis, S3...)
 * cache.ts chỉ phụ thuộc vào interface này, không biết implementation cụ thể
 */
export interface CacheStorage {
  has(key: string): boolean;
  save(key: string, sourceDir: string): void;
  restore(key: string, targetDir: string): void;
}
