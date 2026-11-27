import { ContextChecks } from './ContextChecks';
import { GHtmlHelper } from '@/utils/HTML';
import { WrapDivSnippet } from '@/utils/boundaryWrapper';

export const StackingContextChecks = (function StackingContextChecks() {
  function getDocumentOfElement(element: HTMLElement | null) {
    if (!element) {
      return null;
    }

    let ownerDocument = element.ownerDocument;
    const elIframe = ownerDocument.defaultView
      ?.frameElement as HTMLIFrameElement;

    // Kiểm tra xem phải là tag iframe không
    if (elIframe?.tagName && elIframe.tagName.toUpperCase() === 'IFRAME') {
      // Nếu là iframe, lấy document của iframe
      const iframeDocument =
        elIframe.contentDocument || elIframe.contentWindow?.document;

      // Kiểm tra iframeDocument có tồn tại không
      if (iframeDocument) {
        ownerDocument = iframeDocument;
      }
    }

    // Trả về document phù hợp của phần tử
    return ownerDocument;
  }

  // Kiểm Tra sự va chạm giữa các phần tử (bị bao phủ, đè chồng)
  // Check for collisions between elements
  function isElementCoveredByAnother(
    element: HTMLElement | null,
    rect: {
      top: number;
      left: number;
      bottom?: number;
      right?: number;
      height: number;
      width: number;
      x?: number;
      y?: number;
    }
  ) {
    if (!element || ContextChecks.isElementHidden(element)) {
      return false;
    }

    // let ownerDocument = element.ownerDocument.defaultView.document;
    const ownerDocument = getDocumentOfElement(element);

    // kiểm tra trong khoảng tọa độ
    const elementsUnderneath = ownerDocument?.elementsFromPoint(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2
    );

    if (!elementsUnderneath) {
      return false;
    }

    // Kiểm tra sự đè chồng của các phần tử
    let result = false;
    for (let i = 0; i < elementsUnderneath.length; i++) {
      const el = elementsUnderneath[i] as HTMLElement;
      if (el === element || result) {
        break;
      }

      // Bảo đảm phần tử (el) đang đè chồng là HTMLElement và không bị ẩn
      if (
        // !(el instanceof HTMLElement) ||
        ContextChecks.isElementHidden(el) ||
        ContextChecks.isElementPlugin(el)
      ) {
        continue;
      }

      // Kiểm tra xem phần tử có phải là con của phần tử được chọn hay không?
      if (ContextChecks.isDescendant(element, el)) {
        // const elRect = el.getBoundingClientRect();
        // if (ContextChecks.isRectIntersecting(rect, elRect))
        //     result = true;
      } else {
        if (el.contains(element)) {
          // Trường hợp nếu phần tử cha nằm đầu tiên thì phần tử con chắc chắn nằm trên cùng
          // Reference: stacking order và stacking context
          break;
        }
        // Trong trường hợp không phải là phần tử con
        //  Đang bị đè chồng lên kiểm tra tọa độ phần tử
        // Kiểm tra xem tọa độ phần tử vượt quá tọa độ phần tử được chọn hay không?
        // TODO
        // bị phần tử khác đè chồng lên
        result = true;
      }
    }

    return result;
  }

  function isElementCoveredByElementShadow(
    element: HTMLElement | null,
    rect: {
      top: number;
      left: number;
      bottom?: number;
      right?: number;
      height: number;
      width: number;
      x?: number;
      y?: number;
    }
  ) {
    if (!element || element.ownerDocument.defaultView === window.top) {
      return false;
    }

    const _htmlSnippet = WrapDivSnippet.getHtmlSnippet();
    if (_htmlSnippet) {
      const iframeOffset = GHtmlHelper.getIframeOffset(element);
      const _newPosition = iframeOffset.left + rect.left + rect.width / 2;
      const rectSnippet = _htmlSnippet.getBoundingClientRect();
      if (_newPosition > rectSnippet.left) {
        return true;
      }
    }

    return false;
  }

  // Kiểm tra phần tử bị che lắp
  function isAVisibleElement(
    element: HTMLElement | null,
    rect = {
      top: 0,
      left: 0,
      bottom: 0,
      right: 0,
      height: 0,
      width: 0,
      x: 0,
      y: 0,
    }
  ) {
    // Check element is display or visibility
    const _isElementHidden = ContextChecks.isElementHidden(element);
    const _isElementCoveredByAnother = isElementCoveredByAnother(element, rect);
    const _isElementCoveredByElementShadow = isElementCoveredByElementShadow(
      element,
      rect
    );

    if (
      _isElementHidden ||
      // || !isElementInViewport(element)
      _isElementCoveredByAnother ||
      _isElementCoveredByElementShadow
    ) {
      // Ẩn tooltip
      return false;
    } else {
      // Hiện tooltip
      return true;
    }
  }

  // Export only what is necessary (public)
  return {
    isAVisibleElement,
    getDocumentOfElement,
  };
})();
