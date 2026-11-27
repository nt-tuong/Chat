import { computeFingerprint } from './fingerprint';
import type { BuildReporter } from '../types/buildReporter';
import type { Runner } from '../types/run';
import type { Task } from '../types/task';
import type { TaskResult } from '../types/task';
import type { Cache } from './cache';

/**
 * Scheduler Module
 * "Nhạc trưởng" — chỉ điều phối gọi fingerprint -> cache -> runner -> reporter theo đúng thứ tự
 * Giữ nguyên cách chạy tuần tự để tránh heap memory issues
 */

/**
 * Lỗi riêng để báo hiệu "task đã fail và cần dừng ngay" (khi không bật CONTINUE_ON_ERROR)
 * Scheduler không tự gọi process.exit — việc đó là trách nhiệm của index.ts
 */
export class BuildTaskFailedError extends Error {
  result: TaskResult;

  constructor(result: TaskResult) {
    super(`Task "${result.name}" failed`);
    this.result = result;
  }
}

export class Scheduler {
  constructor(
    private cache: Cache,
    private runner: Runner,
    private reporter: BuildReporter,
    private continueOnError: boolean,
  ) {}

  async run(tasks: Task[]): Promise<TaskResult[]> {
    this.reporter.start(this.continueOnError);

    const results: TaskResult[] = [];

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

      const result: TaskResult = {
        name: task.name,
        status: success ? 'success' : 'failed',
        duration,
        error,
      };

      if (result.status === 'failed' && !this.continueOnError) {
        this.reporter.taskFailedImmediately(result);
        // Dừng ngay, không chạy task còn lại,
        //  không in summary — index.ts sẽ bắt lỗi này và thoát với code 1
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
