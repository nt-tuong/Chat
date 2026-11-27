import { APP } from '@/constants/app';
import { instanceShadowRoot } from '../ShadowRootManager';

export const ContextChecks = (function ContextChecks() {
  // Kiểm tra xem className có bắt đầu bằng 「prefix」 không
  function hasPrefixClassInAncestors(
    element: HTMLElement | null,
    prefix: string
  ) {
    while (element) {
      if (typeof element.className === 'string') {
        const classList = element?.className?.split(/\s+/);
        // So khớp với tiền tố prefix
        if (classList?.some((cls) => cls.startsWith(prefix))) {
          // trả về true nếu tìm thấy
          return true;
        }
      }
      element = /*element.parentNode as HTMLElement | */ null;
    }

    return false;
  }

  // Kiểm tra element thuộc phần tử của Plugin
  function isElementPlugin(element: HTMLElement) {
    const parentDiv = document.querySelector('#' + APP.SIDE_PANEL_ID);
    const parentDivSnippet = document.querySelector('#' + APP.SIDE_PANEL_ID);

    if (
      parentDivSnippet?.contains(element) ||
      parentDiv?.contains(element) ||
      instanceShadowRoot.shadowRoot?.contains(element) ||
      hasPrefixClassInAncestors(element, APP.PREFIX)
    ) {
      return true;
    }

    return false;
  }

  // Kiểm Tra phần tử bị ẩn
  // Check element is display or visibility
  function isElementHidden(element: HTMLElement | null) {
    if (!element) {
      return false;
    }

    const style = window.getComputedStyle(element);
    /**
    * Chỉ kiểm tra phần tử bị ẩn (trường hợp opacity là 0 hay filter blur,...
       thì phần tử được chọn vẫn bị đè và không được tương tác => bị che)
       Có thể mở rộng hàm ra
    */
    let result = style.display === 'none' || style.visibility === 'hidden';

    if (!result) {
      let currentElement = element;

      // Loop through all parent nodes
      while (currentElement.parentNode) {
        currentElement = currentElement.parentNode as HTMLElement;
        if (currentElement instanceof Element) {
          // Get computed styles for the current parent node
          const styles = window.getComputedStyle(currentElement);
          if (styles.display === 'none' || styles.visibility === 'hidden') {
            result = true;
            break;
          }
        } else {
          break;
        }
      }
    }

    return result;
  }

  // Kiểm Tra Vị Trí Trong Viewport
  // Check element in viewport
  function isElementInViewport(element: HTMLElement) {
    const rect = element.getBoundingClientRect();

    return (
      rect.top >= 0 &&
      rect.left >= 0 &&
      rect.bottom <=
        (window.innerHeight || document.documentElement.clientHeight) &&
      rect.right <= (window.innerWidth || document.documentElement.clientWidth)
    );
  }

  // Kiểm tra xem một phần tử có phải là con hoặc cháu của một phần tử được chọn không
  function isDescendant(parent: ParentNode, child: HTMLElement | null) {
    let node = child;
    while (node) {
      if (node === parent) {
        return true;
      }
      node = node.parentElement;
    }

    return false;
  }

  // Kiểm tra 2 phần tử có giao nhau thông qua tọa độ 4 góc
  function isRectIntersecting(rect1: DOMRect, rect2: DOMRect) {
    return (
      rect1.top < rect2.bottom &&
      rect1.bottom > rect2.top &&
      rect1.left < rect2.right &&
      rect1.right > rect2.left
    );
  }

  // Tính toán tọa độ góc của phần tử va chạm trong không gian của phần tử được chọn
  function getElementCornersInTarget(targetRect: DOMRect, elRect: DOMRect) {
    // Nếu âm thì tọa độ nằm ngoài
    // TODO
    return {
      topLeft: {
        x: elRect.left - targetRect.left,
        y: elRect.top - targetRect.top,
      },
      topRight: {
        x: elRect.right - targetRect.left,
        y: elRect.top - targetRect.top,
      },
      bottomLeft: {
        x: elRect.left - targetRect.left,
        y: elRect.bottom - targetRect.top,
      },
      bottomRight: {
        x: elRect.right - targetRect.left,
        y: elRect.bottom - targetRect.top,
      },
    };
  }

  // Lấy các phần tử giao với phần tử đã chọn
  function getIntersectingElements(element: HTMLElement) {
    const targetRect = element.getBoundingClientRect();
    const allElements = document.querySelectorAll('*'); // Lấy tất cả các phần tử trong trang
    const intersectingCorners: {
      element: Element;
      corners: {
        topLeft: { x: number; y: number };
        topRight: { x: number; y: number };
        bottomLeft: { x: number; y: number };
        bottomRight: { x: number; y: number };
      };
    }[] = [];

    allElements.forEach((el) => {
      if (el === element || isElementPlugin(el as HTMLElement)) {
        return;
      } // Bỏ qua phần tử đang kiểm tra

      const elRect = el.getBoundingClientRect();
      if (isRectIntersecting(targetRect, elRect)) {
        const corners = getElementCornersInTarget(targetRect, elRect);
        intersectingCorners.push({
          element: el,
          corners: corners,
        });
      }
    });

    return intersectingCorners;
  }

  // Export only what is necessary (public)
  return {
    isDescendant,
    isElementHidden,
    isElementPlugin,
    isRectIntersecting,
    getIntersectingElements,
    hasPrefixClassInAncestors,
    isElementInViewport,
  };
})();
