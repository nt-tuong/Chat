#!/usr/bin/env node

/**
 * Build Sequential Script (đã tách module, TypeScript)
 * Chạy các lệnh build tuần tự, bắt tất cả lỗi và báo cáo tổng hợp
 * Giữ nguyên cách chạy tuần tự để tránh heap memory issues
 *
 * Entry point này chỉ lắp ráp (composition root) các module lại với nhau,
 * không chứa logic nghiệp vụ. Muốn đổi cache storage, runner, hay reporter
 * chỉ cần sửa ở đây, không cần đụng vào scheduler/cache/fingerprint.
 */

import { Scheduler, BuildTaskFailedError } from './core/scheduler';
import { Cache } from './core/cache';
import { LocalCacheStorage } from './core/cache-storage';
import { NpmScriptRunner } from './core/runner';
import { Reporter } from './core/reporter';
import { buildTasks } from './types/tasks.config';

const CONTINUE_ON_ERROR =
  process.argv.includes('--continue') ||
  process.env.CONTINUE_ON_ERROR === 'true';

const reporter = new Reporter();
const scheduler = new Scheduler(
  new Cache(new LocalCacheStorage()),
  new NpmScriptRunner(),
  reporter,
  CONTINUE_ON_ERROR,
);

// Chạy build
scheduler
  .run(buildTasks)
  .then((results) => {
    reporter.summary(results);

    // Exit với code 1 nếu có bất kỳ lỗi nào
    const failed = results.filter((r) => r.status === 'failed');
    process.exit(failed.length > 0 ? 1 : 0);
  })
  .catch((error: unknown) => {
    if (error instanceof BuildTaskFailedError) {
      process.exit(1);
    }

    const message = error instanceof Error ? error.message : String(error);
    reporter.fatal(message);
    process.exit(1);
  });
