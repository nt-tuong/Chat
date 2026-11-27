import { Task } from './task';

/** Kết quả riêng của việc spawn 1 lệnh build, trước khi bọc thành TaskResult */
export interface RunResult {
  success: boolean;
  error: string | null;
}

/**
 * Interface cho nơi chạy thật sự 1 task (spawn process)
 * Sau này muốn thêm WebpackRunner, ViteRunner chỉ cần implement interface này
 */
export interface Runner {
  run(task: Task): Promise<RunResult>;
}
