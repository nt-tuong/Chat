import { useEffect, useRef } from 'react';
import { inputDeviceManager } from '@/utils/HTML/InputDeviceManager';
import useOverlay from './hooks/useOverLay';
import { GHtmlHelper } from '@/utils/HTML';

export interface IElementProps {}

const Element = (props: IElementProps) => {
  const {} = props;
  const { drawOverlay, clearOverlay } = useOverlay();

  const choosingElementRef = useRef<HTMLElement | null>(null);
  // const iframeObserver = new Map<HTMLIFrameElement, MutationObserver>();
  const iframeObserverRef = useRef<Map<HTMLIFrameElement, MutationObserver>>(
    new Map(),
  );

  // ==========================================================================
  // #region Functions
  const setupObserver = () => {
    // Observer exists to trigger iframe setup code, no callback needed
    const observer = new MutationObserver(() => undefined);
    return observer;
  };

  const setupIframe = async () => {
    const recurse = (contentWindow: any = window) => {
      const iframes = contentWindow.document.querySelectorAll('iframe');
      iframes.forEach((iframe: HTMLIFrameElement) => {
        if (!GHtmlHelper.canAccessIFrame(iframe)) return;

        if (iframe.contentDocument && !iframeObserverRef.current.get(iframe)) {
          iframeObserverRef.current.set(iframe, setupObserver());
        }

        recurse(iframe.contentWindow);
      });
    };

    recurse();
  };

  const reset = () => {
    choosingElementRef.current = null; // reset choosing element
    clearOverlay();
  };

  const handleSelectElement = (el: HTMLElement) => {
    if (el !== choosingElementRef.current) return;
    console.log('handleSelectElement > el', el);
    reset();
  };

  // #endregion
  // ==========================================================================
  // #region Events
  const onPointerDown = (e: any) => {
    // console.log(e);
    // console.log(e.pointerType);
    // console.log('inputType', inputDeviceManager.getType());
    // console.log('isTouchDevice', inputDeviceManager.isTouchDevice());
    const targetEle = e.target as HTMLElement;

    if (
      inputDeviceManager.isTouchOrPen() &&
      choosingElementRef.current !== targetEle
    ) {
      console.log(1111);
      choosingElementRef.current = targetEle;
      drawOverlay(targetEle);
      return;
    }

    // console.log('onPointerDown > targetEle', targetEle);
    handleSelectElement(targetEle);
  };

  const onPointerMove = (e: any) => {
    const targetEle = e.target as HTMLElement;
    // console.log('onPointerMove > targetEle', targetEle);

    // TODO: implement logic
    // Draw overlay
    // If touch event, return not do
    if (inputDeviceManager.isTouchOrPen()) {
      return;
    }

    choosingElementRef.current = targetEle;
    drawOverlay(targetEle);
  };

  const onPointerOut = (e: any) => {
    // If touch event, return not do
    if (inputDeviceManager.isTouchOrPen()) {
      return;
    }

    reset();
  };

  // #endregion
  // ==========================================================================
  // #region Init
  const addEventHandlerForIframes = () => {
    iframeObserverRef.current.forEach(
      (observer: MutationObserver, iframe: HTMLIFrameElement) => {
        const contentDocument = iframe.contentDocument;
        if (!contentDocument) return;

        observer.observe(contentDocument, {
          subtree: true,
          attributes: true,
          childList: true,
          attributeFilter: ['style', 'class'],
        });

        // iframe.addEventListener("load", _dbounce, true);

        // Add event listeners to the iframe's document
        contentDocument.addEventListener('pointerout', onPointerOut, true);
        contentDocument.addEventListener('pointermove', onPointerMove, true);
        contentDocument.addEventListener('pointerdown', onPointerDown, true);
      },
    );
  };

  const addEventHandler = () => {
    window.addEventListener('pointerout', onPointerOut, true);
    window.addEventListener('pointermove', onPointerMove, true);
    window.addEventListener('pointerdown', onPointerDown, true);

    addEventHandlerForIframes();
  };

  const cleanUpEvent = () => {
    // Clean up iframe observers
    iframeObserverRef.current.forEach(
      (observer: MutationObserver, iframe: HTMLIFrameElement) => {
        observer.disconnect();
        const contentDocument = iframe.contentDocument;
        if (!contentDocument) return;
      }
    );

    // Clean up event listeners
    window.removeEventListener('pointerout', onPointerOut, true);
    window.removeEventListener('pointermove', onPointerMove, true);
    window.removeEventListener('pointerdown', onPointerDown, true);
  };

  // #endregion
  // ==========================================================================
  // #region Effects
  useEffect(() => {
    setupIframe();

    addEventHandler();
    return cleanUpEvent;
  }, []);

  // #endregion
  // ==========================================================================

  return (
    <>
      <div>
      </div>
    </>
  );
};

export default Element;
