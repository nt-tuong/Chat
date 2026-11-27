'use strict';

/**
 * Scheduler Module
 * "Nhạc trưởng" — chỉ điều phối gọi fingerprint -> cache -> runner -> reporter theo đúng thứ tự
 * Giữ nguyên cách chạy tuần tự để tránh heap memory issues
 */

const { computeFingerprint } = require('./fingerprint');

/**
 * Lỗi riêng để báo hiệu "task đã fail và cần dừng ngay" (khi không bật CONTINUE_ON_ERROR)
 * Scheduler không tự gọi process.exit — việc đó là trách nhiệm của index.js
 */
class BuildTaskFailedError extends Error {
  constructor(result) {
    super(`Task "${result.name}" failed`);
    this.result = result;
  }
}

class Scheduler {
  constructor(cache, runner, reporter, continueOnError) {
    this.cache = cache;
    this.runner = runner;
    this.reporter = reporter;
    this.continueOnError = continueOnError;
  }

  async run(tasks) {
    this.reporter.start(this.continueOnError);

    const results = [];

    // Chạy từng task tuần tự
    for (const task of tasks) {
      this.reporter.taskStart(task.name);

      const hash = computeFingerprint(task);

      if (this.cache.check(task, hash)) {
        this.cache.restore(task, hash);
        this.reporter.taskCached(task.name);
        results.push({
          name: task.name,
          status: 'cached',
          duration: '0.00',
          error: null,
        });
        continue;
      }

      const startTime = Date.now();
      const { success, error } = await this.runner.run(task);
      const duration = ((Date.now() - startTime) / 1000).toFixed(2);

      const result = {
        name: task.name,
        status: success ? 'success' : 'failed',
        duration,
        error,
      };

      if (result.status === 'failed' && !this.continueOnError) {
        this.reporter.taskFailedImmediately(result);
        // Dừng ngay, giống hệt hành vi script gốc: không chạy task còn lại,
        // không in summary — index.js sẽ bắt lỗi này và thoát với code 1
        throw new BuildTaskFailedError(result);
      }

      this.reporter.taskDone(result);

      if (result.status === 'success') {
        this.cache.save(task, hash);
      }

      results.push(result);
    }

    return results;
  }
}

module.exports = { Scheduler, BuildTaskFailedError };
