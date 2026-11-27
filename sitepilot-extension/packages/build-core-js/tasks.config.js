'use strict';

/**
 * Task Config
 * Danh sách các lệnh build cần chạy
 *
 * inputs:    danh sách file/thư mục dùng để tính fingerprint (phục vụ cache)
 * outputDir: nơi build ra output, dùng để lưu/khôi phục cache
 *
 * LƯU Ý: hãy chỉnh lại inputs/outputDir cho khớp với cấu trúc thật của project,
 * đây chỉ là giá trị mẫu theo quy ước src/<name> -> dist/<name>
 */
const buildTasks = [
  {
    name: 'main',
    command: 'npm',
    args: ['run', 'main'],
    inputs: ['src/main'],
    outputDir: 'dist/main',
  },
  {
    name: 'popup',
    command: 'npm',
    args: ['run', 'popup'],
    inputs: ['src/popup'],
    outputDir: 'dist/popup',
  },
  {
    name: 'options',
    command: 'npm',
    args: ['run', 'options'],
    inputs: ['src/options'],
    outputDir: 'dist/options',
  },
  {
    name: 'sidePanel',
    command: 'npm',
    args: ['run', 'sidePanel'],
    inputs: ['src/sidePanel'],
    outputDir: 'dist/sidePanel',
  },
  {
    name: 'background',
    command: 'npm',
    args: ['run', 'background'],
    inputs: ['src/background'],
    outputDir: 'dist/background',
  },
  {
    name: 'content',
    command: 'npm',
    args: ['run', 'content'],
    inputs: ['src/content'],
    outputDir: 'dist/content',
  },
  {
    name: 'webService',
    command: 'npm',
    args: ['run', 'webService'],
    inputs: ['src/webService'],
    outputDir: 'dist/webService',
  },
];

module.exports = { buildTasks };
