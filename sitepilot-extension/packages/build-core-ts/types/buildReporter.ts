import { TaskResult } from './task';

/** Interface cho nơi log ra console / CI / file... */
export interface BuildReporter {
  start(continueOnError: boolean): void;
  taskStart(name: string): void;
  taskCached(name: string): void;
  taskDone(result: TaskResult): void;
  taskFailedImmediately(result: TaskResult): void;
  summary(results: TaskResult[]): void;
  fatal(message: string): void;
}
