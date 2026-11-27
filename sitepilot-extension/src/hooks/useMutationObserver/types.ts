export type TMutationCallback = (records: MutationRecord[]) => void;

export interface ISubscriberProps {
  id: number;
  target: Node;
  options: MutationObserverInit;
  setMutations: React.Dispatch<React.SetStateAction<MutationRecord[]>>;
  callbacks: Set<TMutationCallback>;
  isActive: boolean;
}

export interface IObserverGroupProps {
  observer: MutationObserver;
  options: MutationObserverInit;
  subscribers: Map<number, ISubscriberProps>;
}

export interface IMutationObserverStatsProps {
  groupCount: number;
  totalSubscribers: number;
  activeSubscribers: number;
  groups: Array<{
    optionsKey: string;
    subscriberCount: number;
    activeCount: number;
    options: MutationObserverInit;
  }>;
}
