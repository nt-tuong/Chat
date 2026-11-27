import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import type { Task } from '../types/task';

/**
 * Fingerprint Module
 * Chỉ chịu trách nhiệm: tính hash (fingerprint) của 1 task
 * dựa trên nội dung input files + context (node version, package.json)
 * Không biết gì về cache, không đọc/ghi cache
 */

/**
 * Duyệt đệ quy 1 thư mục/file, trả về danh sách tất cả file thật sự (không phải thư mục)
 * Bỏ qua node_modules và các thư mục ẩn để tránh hash nhầm hàng ngàn file không liên quan
 */
function walkFiles(inputPath: string): string[] {
  const fullPath = path.resolve(process.cwd(), inputPath);

  if (!fs.existsSync(fullPath)) {
    return [];
  }

  const stat = fs.statSync(fullPath);

  if (stat.isFile()) {
    return [fullPath];
  }

  if (stat.isDirectory()) {
    const entries = fs.readdirSync(fullPath, { withFileTypes: true });
    let files: string[] = [];

    for (const entry of entries) {
      if (entry.name === 'node_modules' || entry.name.startsWith('.')) {
        continue;
      }
      const entryPath = path.join(fullPath, entry.name);
      files = files.concat(walkFiles(entryPath));
    }

    return files;
  }

  return [];
}

/**
 * Hash nội dung của toàn bộ input files thuộc 1 task
 */
function hashInputs(inputs: string[]): string {
  const hash = crypto.createHash('sha256');

  // Sắp xếp file theo tên để đảm bảo thứ tự cố định (không phụ thuộc OS)
  const allFiles = inputs.flatMap((inputPath) => walkFiles(inputPath)).sort();

  for (const filePath of allFiles) {
    const content = fs.readFileSync(filePath);
    hash.update(filePath); // hash luôn cả đường dẫn để tránh trùng nội dung khác file
    hash.update(content);
  }

  return hash.digest('hex');
}

/**
 * Hash phần "context" — những gì ảnh hưởng đến build nhưng không nằm trong source code
 * Ví dụ: version Node.js, nội dung package.json (version deps, scripts...)
 */
function hashContext(): string {
  const hash = crypto.createHash('sha256');

  hash.update(process.version);

  const packageJsonPath = path.resolve(process.cwd(), 'package.json');
  if (fs.existsSync(packageJsonPath)) {
    hash.update(fs.readFileSync(packageJsonPath));
  }

  return hash.digest('hex');
}

/**
 * Tính fingerprint cuối cùng của 1 task = hash(inputs) + hash(context)
 */
export function computeFingerprint(task: Task): string {
  const inputHash = hashInputs(task.inputs || []);
  const contextHash = hashContext();

  return crypto
    .createHash('sha256')
    .update(inputHash)
    .update(contextHash)
    .digest('hex');
}
