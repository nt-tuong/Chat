import { LifecycleStage } from '@/constants/stages';

export interface ILifecycleHookProps {
  callback: (data?: any) => void | Promise<void>;
  once?: boolean;
  priority?: number; // Higher = execute first
}

export interface ILifecycleTransitionProps {
  from: LifecycleStage;
  to: LifecycleStage;
  timestamp: number;
  data?: any;
}
