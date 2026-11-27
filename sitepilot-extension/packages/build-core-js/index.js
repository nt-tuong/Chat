#!/usr/bin/env node
'use strict';

/**
 * Build Sequential Script (đã tách module)
 * Chạy các lệnh build tuần tự, bắt tất cả lỗi và báo cáo tổng hợp
 * Giữ nguyên cách chạy tuần tự để tránh heap memory issues
 *
 * Entry point này chỉ lắp ráp (composition root) các module lại với nhau,
 * không chứa logic nghiệp vụ. Muốn đổi cache storage, runner, hay reporter
 * chỉ cần sửa ở đây, không cần đụng vào scheduler/cache/fingerprint.
 */

const { Scheduler, BuildTaskFailedError } = require('./scheduler');
const { Cache } = require('./cache');
const { LocalCacheStorage } = require('./cache-storage');
const { NpmScriptRunner } = require('./runner');
const { Reporter } = require('./reporter');
const { buildTasks } = require('./tasks.config');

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
  .catch((error) => {
    if (error instanceof BuildTaskFailedError) {
      // Đã log chi tiết lỗi trong scheduler/reporter rồi, ở đây chỉ cần thoát
      // (giống hệt hành vi script gốc khi CONTINUE_ON_ERROR = false)
      process.exit(1);
    }

    reporter.fatal(error.message);
    process.exit(1);
  });
