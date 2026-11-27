import {
  TInputSource,
  TPointerType,
  TListener,
  POINTER_TYPE,
} from '@/models/DomInputTypes';

/**
 * Common channel to announce the entire Frame
 */
class FrameEventBus {
  private currentType: TPointerType = null;

  constructor() {
    this.initialize();
  }

  private initialize() {
    this.currentType = this.detectInitialInput();
  }

  private detectInitialInput(): TPointerType {
    // Better detection based on multiple signals
    const hasCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    const hasTouchSupport =
      'ontouchstart' in window || navigator.maxTouchPoints > 0;

    if (hasCoarsePointer || hasTouchSupport) {
      return POINTER_TYPE.TOUCH;
    }

    return null;
  }

  // Events
  private listeners = new Set<TListener>();

  subscribe(callback: TListener) {
    this.listeners.add(callback);

    return () => this.listeners.delete(callback);
  }

  notify(props: TInputSource) {
    const { pointerType } = props;
    if (pointerType && pointerType !== this.currentType) {
      this.currentType = pointerType;
      this.listeners.forEach((callback) => callback(props));

      return;
    }
  }

  // Clear all subscribers
  clear() {
    this.listeners.clear();
  }

  getListenerCount() {
    return this.listeners.size;
  }

  getType() {
    return this.currentType;
  }

  isTouchDevice() {
    return this.currentType === POINTER_TYPE.TOUCH;
  }

  isMouseDevice() {
    return this.currentType === POINTER_TYPE.MOUSE;
  }

  isPenDevice() {
    return this.currentType === POINTER_TYPE.PEN;
  }

  isTouchOrPen() {
    return (
      this.currentType === POINTER_TYPE.TOUCH ||
      this.currentType === POINTER_TYPE.PEN
    );
  }
}

// Singleton instance
export const frameEventBus = new FrameEventBus();
