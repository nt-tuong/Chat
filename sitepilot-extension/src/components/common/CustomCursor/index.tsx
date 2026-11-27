import { useEffect, useRef } from 'react';

// Utils
import { GHtmlHelper } from '@/utils/HTML';
import { useDebounce } from '@/hooks/useDebounce';

// Constants
import {
  CORE_RADIUS,
  RIPPLE_2,
  RIPPLE_3,
  DELAY_TIME,
  RIPPLE_DURATION_RATIO,
  RIPPLE_SCALE,
  STROKE_WIDTH,
  SVG_CENTER,
  SVG_SIZE,
  TOTAL_FRAMES,
} from '@/constants/ui/animations';

const CURSOR_ID = 'custom-cursor-style';

interface ICustomCursorProps {
  enabled: boolean;
  color: string;
  isRipple?: boolean;
  customCursorUrl?: string;
  isAnimated?: boolean;
  customApplyCursorStyle?: () => void;
}

const GCustomCursor = (props: ICustomCursorProps) => {
  const {
    enabled = false,
    color = '#535561',
    customCursorUrl,
    isAnimated = false,
    isRipple = false,
    customApplyCursorStyle,
  } = props;

  const frameRef = useRef(0);
  const rafIdRef = useRef<number | null>(null); // rafIdRef is used to update cursor with requestAnimationFrame
  const observersRef = useRef<Map<Document, MutationObserver>>(new Map()); // observerRef is used to observe documents for new iframe additions

  const generateSvg = () => {
    const svg = `
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path
                    d="M10.2929 10.2929L1.70711 1.70711C1.07714 1.07714
                        1.52331 0 2.41421 0H11C11.5523 0 12 0.447715 
                        12 1V9.58579C12 10.4767 10.9229 10.9229 
                        10.2929 10.2929Z"
                    fill="${color}"
                />
            </svg>
        `;

    return svg;
  };

  const generateSvgRipple = (frame: number) => {
    const t = (frame % TOTAL_FRAMES) / TOTAL_FRAMES; // 0 → 1
    let r2, o2, r3, o3;

    if (t <= RIPPLE_DURATION_RATIO) {
      // RippleGrow2
      const p = t / RIPPLE_DURATION_RATIO; // 0 → 1 in 70%

      r2 =
        RIPPLE_2.START_RADIUS +
        p * (RIPPLE_2.END_RADIUS - RIPPLE_2.START_RADIUS); // 1 → 6
      o2 = RIPPLE_2.START_OPACITY * (1 - p); // 0.4 → 0

      // RippleGrow3
      r3 =
        RIPPLE_3.START_RADIUS +
        p * (RIPPLE_3.END_RADIUS - RIPPLE_3.START_RADIUS); // 2 → 10
      o3 = RIPPLE_3.START_OPACITY * (1 - p); // 0.3 → 0
    } else {
      // Keep final values
      r2 = RIPPLE_2.END_RADIUS;
      o2 = 0;

      r3 = RIPPLE_3.END_RADIUS;
      o3 = 0;
    }

    const radius2 = r2 * RIPPLE_SCALE;
    const radius3 = r3 * RIPPLE_SCALE;

    // Core: small circle in the middle, always visible
    return `
    <svg xmlns="http://www.w3.org/2000/svg"
         width="${SVG_SIZE}"
         height="${SVG_SIZE}"
         viewBox="0 0 ${SVG_SIZE} ${SVG_SIZE}"
         fill="none">
      <!-- Core -->
      <circle
        cx="${SVG_CENTER}"
        cy="${SVG_CENTER}"
        r="${CORE_RADIUS}"
        fill="${color}" />
      <!-- Ripple 2 -->
      <circle
        cx="${SVG_CENTER}"
        cy="${SVG_CENTER}"
        r="${radius2}"
        stroke="${color}"
        stroke-width="${STROKE_WIDTH}"
        fill="none"
        opacity="${o2}" />

      <!-- Ripple 3 -->
      <circle
        cx="${SVG_CENTER}"
        cy="${SVG_CENTER}"
        r="${radius3}"
        stroke="${color}"
        stroke-width="${STROKE_WIDTH}"
        fill="none"
        opacity="${o3}" />
    </svg>
  `;
  };

  const generateCursorUrl = () => {
    const svg = isRipple ? generateSvgRipple(frameRef.current) : generateSvg();
    const svgUrl = `url("data:image/svg+xml;utf8,${encodeURIComponent(
      svg,
    )}") 0 0`;

    return svgUrl;
  };

  const applyCursorStyle = () => {
    const frame = frameRef.current;
    const svgUrl = customCursorUrl || generateCursorUrl();

    const cssCursor = `
            *, *::before, *::after {
                cursor: ${svgUrl}, auto !important;
            }
            button, a, [role="button"], input, select, textarea {
                cursor: ${svgUrl}, pointer !important;
            }
        `;

    // Add style to main document
    let styleEl = document.getElementById(CURSOR_ID);
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = CURSOR_ID;
      document.head.appendChild(styleEl);
    }
    styleEl.innerHTML = cssCursor;

    // Add style to all iframes
    const iframes = GHtmlHelper.getAllIframes();
    iframes.forEach((iframe) => {
      try {
        const doc = iframe.contentDocument || iframe.contentWindow?.document;
        if (!doc) {
          return;
        }

        let iframeStyle = doc.getElementById(CURSOR_ID);
        if (!iframeStyle) {
          iframeStyle = doc.createElement('style');
          iframeStyle.id = CURSOR_ID;
          doc.head.appendChild(iframeStyle);
        }

        iframeStyle.innerHTML = cssCursor;
      } catch {
        // Skip cross-origin iframe
      }
    });

    frameRef.current = frame + 1;

    // Update cursor with interval
    if (isAnimated) {
      rafIdRef.current = requestAnimationFrame(applyCursorStyle);
    }
  };

  const clearCursorStyle = () => {
    // Clear requestAnimationFrame
    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    // Disconnect observer
    observersRef.current.forEach((observer, documentKey) => {
      observer.disconnect();
      observersRef.current.delete(documentKey);
    });

    // Remove style from main document
    const styleEl = document.getElementById(CURSOR_ID);
    if (styleEl) {
      styleEl.remove();
    }

    // Get all iframes, remove style from them
    const iframes = GHtmlHelper.getAllIframes();
    iframes.forEach((iframe) => {
      try {
        const doc = iframe.contentDocument || iframe.contentWindow?.document;
        if (!doc) {
          return;
        }

        const iframeStyle = doc.getElementById(CURSOR_ID);
        if (iframeStyle) {
          iframeStyle.remove();
        }
      } catch {
        // Skip nested search
      }
    });
  };

  const _debounce = useDebounce(function (doc: Document) {
    setupObserver(doc);
  }, DELAY_TIME);

  const _debounceApplyCursorStyle = useDebounce(function () {
    applyCursorStyle();
  }, DELAY_TIME);

  /**
   * Setup observer to observe the document body for new iframe additions
   * @param doc - document to observe
   */
  const setupObserver = (doc: Document) => {
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'childList') {
          mutation.addedNodes.forEach((node) => {
            // Apply cursor style to the main document
            _debounceApplyCursorStyle();

            if (node.nodeName.toLowerCase() === 'iframe') {
              const iframe = node as HTMLIFrameElement;
              try {
                // When iframe load new attach observer
                iframe.addEventListener(
                  'load',
                  () => {
                    try {
                      if (iframe.contentDocument) {
                        _debounce(iframe.contentDocument);
                      }
                    } catch {
                      // Skip cross-origin iframe
                    }
                  },
                  true,
                );

                // If iframe is ready now
                if (iframe.contentDocument) {
                  _debounce(iframe.contentDocument);
                }
              } catch {
                // Skip cross-origin iframe
              }
            }
          });
        }
      }
    });

    observer.observe(doc.body, {
      childList: true,
      subtree: true,
    });

    observersRef.current.set(doc, observer);
  };

  useEffect(() => {
    // Cleanup when component unmounts
    return () => clearCursorStyle();
  }, []);

  useEffect(() => {
    if (enabled) {
      if (customApplyCursorStyle) {
        customApplyCursorStyle();

        // // it's not needed because customApplyCursorStyle is used to apply cursor style to the iframe
        // setupObserver(document);
        return () => {};
      }

      // Apply cursor style to the main document
      applyCursorStyle();

      _debounce(document);

      return () => {};
    }

    // Remove cursor
    clearCursorStyle();

    // Cleanup when component unmounts
    return () => clearCursorStyle();
  }, [
    enabled,
    color,
    isRipple,
    isAnimated,
    customCursorUrl,
    customApplyCursorStyle,
  ]);

  return null; // This component only handles side-effect
};

export default GCustomCursor;
