/**
 * Custom style-loader insert function for Shadow DOM
 * Injects webpack-bundled CSS into Shadow Root instead of document head
 *
 * @param {HTMLStyleElement} styleElement - Style element created by style-loader
 */

const { APP } = require('../../src/constants/app.ts');
const lifecycle = require('../../src/manager/LifecycleManager.ts');
const { consolidateHostStyles } = require('../utils/style-consolidator.js');

function shadowDomStyleInjector(styleElement) {
  const RETRY_DELAY = 100;
  const MAX_RETRIES = 50; // 5 seconds max
  let retryCount = 0;

  const injectStyles = () => {
    const rootElement = document.querySelector(`#${APP.MAIN_APP_ID}`);

    // Retry if shadow root not yet available
    if (!rootElement?.shadowRoot) {
      if (retryCount++ < MAX_RETRIES) {
        setTimeout(injectStyles, RETRY_DELAY);
      } else {
        console.error(
          '[Style Injector] Shadow root not found after max retries'
        );
      }
      return;
    }

    const shadowRoot = rootElement.shadowRoot;

    // Check if already injected to prevent duplicates
    if (shadowRoot.querySelector(`style[${APP.STYLE_NAME}="true"]`)) {
      console.warn('[Style Injector] Styles already injected, skipping...');
      return;
    }

    // Clone to avoid mutations
    const clonedStyle = styleElement.cloneNode(true);

    let cssContent = clonedStyle.textContent || '';

    // Process and consolidate
    cssContent = consolidateHostStyles(cssContent);
    clonedStyle.textContent = cssContent;

    // Inject into shadow root
    shadowRoot.appendChild(clonedStyle);

    // Notify completion
    const event = new CustomEvent('onExtensionStyleRenderComplete', {
      detail: { shadowRoot, styleElement: clonedStyle },
    });
    document.dispatchEvent(event);

    console.info(
      '[Style Injector] Styles successfully injected into Shadow DOM'
    );
  };

  // Start injection
  injectStyles();
}

module.exports = shadowDomStyleInjector;
