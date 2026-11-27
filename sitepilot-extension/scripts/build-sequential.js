#!/usr/bin/env node

/**
 * Build Sequential Script
 * Chạy các lệnh build tuần tự, bắt tất cả lỗi và báo cáo tổng hợp
 * Giữ nguyên cách chạy tuần tự để tránh heap memory issues
 */

const { spawn } = require('child_process');
const CONTINUE_ON_ERROR =
  process.argv.includes('--continue') ||
  process.env.CONTINUE_ON_ERROR === 'true';

// Danh sách các lệnh build cần chạy
const buildTasks = [
  { name: 'main', command: 'npm', args: ['run', 'main'] },
  { name: 'popup', command: 'npm', args: ['run', 'popup'] },
  { name: 'options', command: 'npm', args: ['run', 'options'] },
  { name: 'sidePanel', command: 'npm', args: ['run', 'sidePanel'] },
  { name: 'background', command: 'npm', args: ['run', 'background'] },
  { name: 'content', command: 'npm', args: ['run', 'content'] },
  { name: 'webService', command: 'npm', args: ['run', 'webService'] },
];

// Màu sắc cho console (hỗ trợ Windows)
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function runTask(task) {
  return new Promise((resolve) => {
    const startTime = Date.now();
    log(`\n[${task.name}] Starting...`, 'cyan');

    const child = spawn(task.command, task.args, {
      stdio: 'inherit',
      shell: true,
      cwd: process.cwd(),
    });

    let errorOutput = '';

    child.on('error', (error) => {
      errorOutput = error.message;
    });

    child.on('close', (code) => {
      const duration = ((Date.now() - startTime) / 1000).toFixed(2);

      if (code === 0) {
        log(`[${task.name}] SUCCESS (${duration}s)`, 'green');
        resolve({ name: task.name, success: true, duration, error: null });
      } else {
        log(`[${task.name}] FAILED (${duration}s)`, 'red');
        resolve({
          name: task.name,
          success: false,
          duration,
          error: errorOutput || `Exit code: ${code}`,
        });
      }
    });
  });
}

async function buildAll() {
  log('\n' + '='.repeat(60), 'blue');
  log(
    `Starting Sequential Build Process${CONTINUE_ON_ERROR ? ' (Continue on error)' : ''}`,
    'blue',
  );
  log('='.repeat(60) + '\n', 'blue');

  const results = [];

  // Chạy từng task tuần tự
  for (const task of buildTasks) {
    const result = await runTask(task);
    if (!result.success && !CONTINUE_ON_ERROR) {
      log(`[${task.name}] FAILED (${result.duration}s)`, 'red');
      log(`[${task.name}] Error: ${result.error}`, 'red');
      process.exit(1);
    }
    results.push(result);
  }

  // Báo cáo tổng hợp
  log('\n' + '='.repeat(60), 'blue');
  log('Build Summary', 'blue');
  log('='.repeat(60), 'blue');

  const successful = results.filter((r) => r.success);
  const failed = results.filter((r) => !r.success);
  const totalDuration = results.reduce(
    (sum, r) => sum + parseFloat(r.duration),
    0,
  );

  log(`\nSuccessful: ${successful.length}/${results.length}`, 'green');
  if (failed.length > 0) {
    log(`Failed: ${failed.length}/${results.length}`, 'red');
    log(`\nFailed tasks:`, 'red');
    failed.forEach((task) => {
      log(`  - ${task.name}`, 'red');
    });
  }

  log(`\n Total duration: ${totalDuration.toFixed(2)}s`, 'cyan');

  // Chi tiết từng task
  log('\n' + '-'.repeat(60), 'yellow');
  log('Task Details:', 'yellow');
  log('-'.repeat(60), 'yellow');
  results.forEach((result) => {
    const status = result.success ? 'SUCCESS' : 'FAILED';
    const color = result.success ? 'green' : 'red';
    log(`  ${status} ${result.name.padEnd(12)} ${result.duration}s`, color);
  });

  log('\n' + '='.repeat(60) + '\n', 'blue');

  // Exit với code 1 nếu có bất kỳ lỗi nào
  if (failed.length > 0) {
    log('Build completed with errors!', 'red');
    process.exit(1);
  } else {
    log('All builds completed successfully!', 'green');
    process.exit(0);
  }
}

// Chạy build
buildAll().catch((error) => {
  log(`\nFatal error: ${error.message}`, 'red');
  process.exit(1);
});
