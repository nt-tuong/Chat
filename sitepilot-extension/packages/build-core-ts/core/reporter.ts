import { TaskResult } from '../types/task';
import type { BuildReporter } from '../types/buildReporter';

/**
 * Reporter Module
 * Chỉ chịu trách nhiệm: log ra console + in báo cáo tổng hợp
 * Không biết gì về cache, fingerprint, hay cách task được chạy
 */

// Màu sắc cho console (hỗ trợ Windows)
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
} as const;

type ColorName = keyof typeof colors;

function log(message: string, color: ColorName = 'reset'): void {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

export class Reporter implements BuildReporter {
  start(continueOnError: boolean): void {
    log('\n' + '='.repeat(60), 'blue');
    log(
      `Starting Sequential Build Process${continueOnError ? ' (Continue on error)' : ''}`,
      'blue',
    );
    log('='.repeat(60) + '\n', 'blue');
  }

  taskStart(name: string): void {
    log(`\n[${name}] Starting...`, 'cyan');
  }

  taskCached(name: string): void {
    log(`[${name}] CACHE HIT — skipping build`, 'yellow');
  }

  taskDone(result: TaskResult): void {
    if (result.status === 'success') {
      log(`[${result.name}] SUCCESS (${result.duration}s)`, 'green');
    } else if (result.status === 'failed') {
      log(`[${result.name}] FAILED (${result.duration}s)`, 'red');
    }
  }

  taskFailedImmediately(result: TaskResult): void {
    log(`[${result.name}] FAILED (${result.duration}s)`, 'red');
    log(`[${result.name}] Error: ${result.error}`, 'red');
  }

  // Báo cáo tổng hợp
  summary(results: TaskResult[]): void {
    log('\n' + '='.repeat(60), 'blue');
    log('Build Summary', 'blue');
    log('='.repeat(60), 'blue');

    const successful = results.filter(
      (r) => r.status === 'success' || r.status === 'cached',
    );
    const failed = results.filter((r) => r.status === 'failed');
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
      const status =
        result.status === 'cached'
          ? 'CACHED '
          : result.status === 'success'
            ? 'SUCCESS'
            : 'FAILED ';
      const color: ColorName =
        result.status === 'failed'
          ? 'red'
          : result.status === 'cached'
            ? 'yellow'
            : 'green';
      log(`  ${status} ${result.name.padEnd(12)} ${result.duration}s`, color);
    });

    log('\n' + '='.repeat(60) + '\n', 'blue');

    if (failed.length > 0) {
      log('Build completed with errors!', 'red');
    } else {
      log('All builds completed successfully!', 'green');
    }
  }

  fatal(message: string): void {
    log(`\nFatal error: ${message}`, 'red');
  }
}
