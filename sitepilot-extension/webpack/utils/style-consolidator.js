/**
 * CSS utility functions for Shadow DOM styles
 */

/**
 * Consolidates multiple :host blocks into a single one
 * and transforms :root selectors to :host
 *
 * @param cssString - Raw CSS string
 * @returns Processed CSS optimized for Shadow DOM
 */
function consolidateHostStyles(cssString) {
  // Transform :root to :host
  let processed = cssString.replaceAll(':root', ':host');

  // Extract all :host blocks
  const hostRegex = /:host\s*\{([^}]*)\}/g;
  const hostContents = [];
  let match;

  while ((match = hostRegex.exec(processed)) !== null) {
    hostContents.push(match[1].trim());
  }

  // Remove all :host blocks
  processed = processed.replace(hostRegex, '');

  // Combine into single :host block
  if (hostContents.length > 0) {
    const consolidatedHost = hostContents.join(' ').trim();
    processed = `:host {\n  ${consolidatedHost}\n}\n\n${processed}`;
  }

  return processed.trim();
}

/**
 * Minifies CSS by removing comments and extra whitespace
 */
function minifyCSS(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '') // Remove comments
    .replace(/\s+/g, ' ') // Collapse whitespace
    .replace(/\s*([{}:;,])\s*/g, '$1') // Remove space around symbols
    .trim();
}

/**
 * Validates CSS content
 */
function isValidCSS(css) {
  try {
    const style = document.createElement('style');
    style.textContent = css;
    return style.sheet !== null;
  } catch {
    return false;
  }
}

module.exports = {
  consolidateHostStyles,
  minifyCSS,
  isValidCSS,
};
