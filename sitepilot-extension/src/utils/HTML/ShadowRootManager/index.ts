// ShadowRootManager.ts
import { APP } from '@/constants/app';
import { ModeAppEnum } from '@/constants/enum';

class ShadowRootManager {
  private static _instance: ShadowRootManager;
  private _shadowRoot: ShadowRoot | null = null;
  private _shadowRootStyle: CSSStyleDeclaration | null = null;
  private _mode: ModeAppEnum = ModeAppEnum.EXTENSION;
  private _divApp: HTMLElement | null = null;

  private constructor() {
    this._initListener();
  }

  public static get instance(): ShadowRootManager {
    if (!this._instance) {
      this._instance = new ShadowRootManager();
    }

    return this._instance;
  }

  private _initListener() {
    document.addEventListener('onExtensionStyleRenderComplete', () => {
      const rootElement = document.querySelector(
        `#${APP.MAIN_APP_ID}`
      ) as HTMLElement;
      const shadow = rootElement?.shadowRoot;
      if (!shadow) {
        return;
      }

      this._shadowRoot = shadow;

      const styleElement = shadow.querySelector(
        `style[${APP.STYLE_NAME}]`
      ) as HTMLStyleElement;
      if (styleElement?.sheet) {
        const cssRules = styleElement.sheet.cssRules;
        for (let i = 0; i < cssRules.length; i++) {
          const rule = cssRules[i] as CSSStyleRule;
          if (rule.selectorText === ':host') {
            this._shadowRootStyle = rule.style;
            break;
          }
        }
      }
    });
  }

  public setMode(mode: ModeAppEnum) {
    this._mode = mode;
  }

  public get mode(): ModeAppEnum {
    return this._mode;
  }

  public get shadowRoot(): ShadowRoot | null {
    return this._shadowRoot;
  }

  public setDivApp(divApp: HTMLElement | null): HTMLElement | null {
    return this._divApp = divApp;
  }

  public getDivApp(): HTMLElement | null {
    return this._divApp;
  }

  public getMainAppElement(): HTMLElement | null {
    return this._shadowRoot?.getElementById(APP.MAIN_APP_ID) || null;
  }

  public get style(): CSSStyleDeclaration | null {
    return this._shadowRootStyle;
  }

  public setStyleVar(name: string, value: string) {
    this._shadowRootStyle?.setProperty(name, value);
  }

  public setStyle(name: keyof CSSStyleDeclaration, value: string) {
    if (this._shadowRootStyle && name in this._shadowRootStyle) {
      (this._shadowRootStyle[name] as any) = value;
    }
  }
}

export const instanceShadowRoot = ShadowRootManager.instance;
