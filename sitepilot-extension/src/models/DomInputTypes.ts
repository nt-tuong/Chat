// HtmlEvents.ts
export const FRAME_TYPE = {
  MAIN: 'main',
  SUB: 'iframe',
} as const;

export type TFrameType = (typeof FRAME_TYPE)[keyof typeof FRAME_TYPE];

export const POINTER_TYPE = {
  MOUSE: 'mouse',
  TOUCH: 'touch',
  PEN: 'pen',
  NULL: null,
} as const;

export type TPointerType = (typeof POINTER_TYPE)[keyof typeof POINTER_TYPE];

export type TListener = (props: any) => void;

export type TInputSource = {
  pointerType: TPointerType;
  typeFrame?: TFrameType;
};

export interface IFrameObserverProps {
  observe(iframe: HTMLIFrameElement): void;
  disconnect(): void;
  getInputType(): TPointerType;
}
