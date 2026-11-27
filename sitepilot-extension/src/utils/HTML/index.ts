/**
 * Get all iframes (including nested ones)
 * @param doc - document to get iframes from
 * @returns all iframes
 */
function getAllIframes(doc: Document = document): HTMLIFrameElement[] {
  const iframes: HTMLIFrameElement[] = [];
  const directIframes = Array.from(doc.querySelectorAll('iframe'));

  directIframes.forEach((iframe) => {
    iframes.push(iframe);
    try {
      const iframeDoc =
        iframe.contentDocument || iframe.contentWindow?.document;
      if (iframeDoc) {
        // Recursively get iframes from within this iframe
        const nestedIframes = getAllIframes(iframeDoc);
        iframes.push(...nestedIframes);
      }
    } catch {
      // Skip nested search
    }
  });

  return iframes;
};

function canAccessIFrame(iframe: HTMLIFrameElement): boolean {
  try {
    const doc = iframe.contentDocument ?? iframe.contentWindow?.document;

    return !!doc?.body?.innerHTML;
  } catch {
    return false;
  }
}

/**
 * Get iframe offset
 * @param element - The HTML element to calculate the offset for.
 * @returns An object containing the top and left offset values.
 */
function getIframeOffset(element: HTMLElement | null) {
  const offset = {
    top: 0,
    left: 0,
  };

  if (!element) {
    return offset;
  }

  let targetWindow: Window | null = element.ownerDocument.defaultView;

  // Traverse through the parent windows (iframes) to accumulate offsets
  while (targetWindow && targetWindow !== window.top) {
    const targetIframe = targetWindow.frameElement as HTMLIFrameElement;

    if (targetIframe) {
      const targetIframeRect = targetIframe.getBoundingClientRect();
      // Accumulate the offset by adding the iframe position (rect) and scroll offsets
      offset.top += targetIframeRect.top;
      offset.left += targetIframeRect.left;
    }

    targetWindow = targetWindow.parent;
  }

  return offset;
};

function getViewportSize() {
  const isIOS =
    window.visualViewport && /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const base = isIOS
    ? {
        w: document.documentElement.clientWidth || window.innerWidth,
        h: document.documentElement.clientHeight || window.innerHeight,
      }
    : { w: window.innerWidth, h: window.innerHeight };
  return { w: base.w + 200, h: base.h + 200 };
};

function buildCutoutPath({
  width = 0,
  height = 0,
  x = 0,
  y = 0,
  r = 0,
}: IOverLayPath): string {
  const topLeft = r;
  const topRight = r;
  const bottomRight = r;
  const bottomLeft = r;

  return `\
        M${x + topLeft},${y}\
        a${topLeft},${topLeft},0,0,0,-${topLeft},${topLeft}\
        V${height + y - bottomLeft}\
        a${bottomLeft},${bottomLeft},0,0,0,${bottomLeft},${bottomLeft}\
        H${width + x - bottomRight}\
        a${bottomRight},${bottomRight},0,0,0,${bottomRight},-${bottomRight}\
        V${y + topRight}\
        a${topRight},${topRight},0,0,0,-${topRight},-${topRight}\
        Z`;
};

function buildMultiOverlayPathD(openings: IOverLayPath[]): string {
  const { w, h } = getViewportSize();

  const outer = `M${w},${h} H0 V0 H${w} V${h} Z`;
  const holes = openings.map(buildCutoutPath).join('');
  return (outer + holes).replace(/\s/g, '');
};

function applyOverlayPath(path: SVGPathElement, opening: IOverLayPath) {
  const { width = 0, height = 0, r = 0 } = opening;
  const topLeft = r;
  const topRight = r;
  const bottomRight = r;

  const { w, h } = getViewportSize();
  const STROKE_DASHARRAY = 400;
  const ratio =
    ((width - topLeft - topRight) * (height - topRight - bottomRight)) /
    (w * h);

  path.style.strokeDasharray =
    ratio > 1
      ? `${STROKE_DASHARRAY * Math.ceil(ratio)}%`
      : `${STROKE_DASHARRAY}%`;
  path.setAttribute('d', buildMultiOverlayPathD([opening]));
};

function computeOverlayOpeningProperties(
  element: HTMLElement,
  options: IOverlayOpeningOptions = {},
) {
  const {
    x,
    y,
    width: elementWidth,
    height: elementHeight,
  } = element.getBoundingClientRect();

  const {
    overlayPaddingWidth = 1,
    overlayPaddingHeight = 1,
    borderThickness = 1,
  } = options;

  let width = 0;
  let height = 0;
  if (
    element.tagName.toLowerCase() === 'path' ||
    element.tagName.toLowerCase() === 'g'
  ) {
    const mySvgBox = element.getBoundingClientRect();
    width = mySvgBox.width;
    height = mySvgBox.height;
  } else {
    width = elementWidth || 0;
    height = elementHeight || 0;
  }

  // calculate the opening properties of the overlay
  const openingProperties = {
    width: width + overlayPaddingWidth,
    height: height + overlayPaddingHeight,
    // calculate the x and y of overlay to fit with the hovered element
    x: x - overlayPaddingWidth / 2 + borderThickness / 2,
    y: y - overlayPaddingHeight / 2 + borderThickness / 2,
    r: 4,
  };

  // TODO implement logic of iframe
  // get the iframe offset of the hovered element
  const iframeOffset = getIframeOffset(element);

  // if the iframe offset is not null, add the iframe offset to the opening properties
  // this is to ensure the overlay is displayed correctly when the hovered_element is in the iframe
  if (iframeOffset) {
    openingProperties.x += iframeOffset.left;
    openingProperties.y += iframeOffset.top;
  }

  return openingProperties;
}

export const GHtmlHelper = {
  getAllIframes,
  canAccessIFrame,
  getIframeOffset,
  applyOverlayPath,
  computeOverlayOpeningProperties
};
