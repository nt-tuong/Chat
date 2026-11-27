import { APP } from '@/constants/app';
import { instanceShadowRoot } from '@/utils/HTML/ShadowRootManager';

export const WrapDivSnippet = (() => {
  let wrapper: HTMLElement | null | undefined = undefined;
  let elementSnippet: HTMLElement | null | undefined = undefined;

  /**
   * Initialize the wrapper
   *
   */
  function initialize() {
    const element = document.getElementById(APP.SNIPPET_APP_ID);
    if (element) {
      // Set style for snippet element
  element.style.position = 'fixed';
      element.style.pointerEvents = 'none';
      element.style.top = '0';
      element.style.left = '0';
      element.style.zIndex = `${Number.MAX_SAFE_INTEGER}`; // Always on top

      const visualViewport = window.visualViewport;
      element.style.width = `${
        visualViewport?.width ?? document.body.clientWidth
      }px`;
      element.style.height = `${
        visualViewport?.height ?? document.body.clientHeight
      }px`;
    }

    setWrapDivSnippet(element);
  }

  function setWrapDivSnippet(wrapperElement: HTMLElement | null | undefined) {
    if (wrapperElement) {
      wrapper = wrapperElement;
    }
  }

  function getWrapDivSnippet() {
    return wrapper ?? undefined;
  }

  function getWrapDivWidth(): number {
    return wrapper?.getBoundingClientRect().right ?? 0;
  }

  /**
   * Set the html snippet
   * @param isOpenSidePanel - is open side panel
   * @returns
   */
  function setHtmlSnippet(isOpenSidePanel: boolean) {
    if (isOpenSidePanel) {
      elementSnippet =
        instanceShadowRoot.shadowRoot?.getElementById('s7-SidePanel');
    } else {
      elementSnippet = undefined;
    }
  }

  function getHtmlSnippet(): HTMLElement | null | undefined {
    return elementSnippet;
  }

  /**
   * Set the wrapper width to the element left
   * @param elementPanel - element panel
   * @returns
   */
  function setWrapperWidthToElementLeft(
    elementPanel: HTMLElement | null | undefined = undefined
  ) {
    let left: number | undefined = document.body.clientWidth || undefined;

    let element = elementPanel;
    if (!element) {
      element = getHtmlSnippet();
    }

    if (element && element.getBoundingClientRect().left !== 0) {
      left = element.getBoundingClientRect().left;
    }

    if (wrapper) {
      wrapper.style.width = `${left}px`;
      wrapper.style.boxSizing = 'border-box';
      wrapper.style.overflow = 'hidden';
    }

    return left;
  }

  return {
    initialize,
    setWrapDivSnippet,
    getWrapDivSnippet,
    getWrapDivWidth,
    setHtmlSnippet,
    getHtmlSnippet,
    setWrapperWidthToElementLeft,
  };
})();
