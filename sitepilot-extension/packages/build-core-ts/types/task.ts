/**
 * 1 task build cần chạy
 */
export interface Task {
  name: string;
  command: string;
  args: string[];
  /** danh sách file/thư mục dùng để tính fingerprint (phục vụ cache) */
  inputs: string[];
  /** nơi build ra output, dùng để lưu/khôi phục cache */
  outputDir: string;
}

/** Trạng thái cuối cùng của 1 task sau khi scheduler xử lý */
export type TaskStatus = 'success' | 'failed' | 'cached';

/** Kết quả trả về sau khi 1 task chạy xong (hoặc cache hit) */
export interface TaskResult {
  name: string;
  status: TaskStatus;
  duration: string;
  error: string | null;
}
