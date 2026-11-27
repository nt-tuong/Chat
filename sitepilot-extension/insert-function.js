import { APP } from './src/constants/app';

function insertIntoTarget(linkTag) {
  document.addEventListener('onExtensionRenderComplete', function () {
    const root = document.querySelector('#' + APP.MAIN_APP_ID).shadowRoot;
    if (root) {
      const consolidatedCssString = consolidateHostStyles(linkTag.textContent);
      linkTag.textContent = consolidatedCssString;
      root.appendChild(linkTag);

      // Create the event
      const event = new CustomEvent('onExtensionStyleRenderComplete');

      // Dispatch/Trigger/Fire the event
      document.dispatchEvent(event);
    }
  });
}

function consolidateHostStyles(cssStringValue) {
  const cssString = cssStringValue.replaceAll(':root', ':host');

  // Regular expression to match all :host blocks
  const hostRegEx = /:host\s*{([^}]*)}/g;
  let match;
  let hostContent = '';

  // Extract all :host blocks and combine them
  while ((match = hostRegEx.exec(cssString)) !== null) {
    hostContent += match[1].trim() + ' ';
  }

  // Remove extra whitespaces
  hostContent = hostContent.trim();

  // Replace all :host blocks with a single consolidated one
  const consolidatedCss = cssString.replace(hostRegEx, '');

  // Add the single consolidated :host block to the beginning of the result
  const result = ':host {' + hostContent + '} ' + consolidatedCss;

  return result;
}

export default insertIntoTarget;
