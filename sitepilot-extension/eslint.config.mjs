import * as eslint from '@site-pilot/eslint-config/eslint';

export default [
  // --- Base global setup ---
  ...eslint.base,

  // --- Default ESLint configuration for JavaScript ---
  ...eslint.javascript,

  // --- React (JS) config ---
  ...eslint.react,

  // --- TypeScript config ---
  ...eslint.typescript,

  // --- React (TSX/JSX) config ---
  ...eslint.react,

  // --- Quality & Style config ---
  ...eslint.quality,
  ...eslint.style,

  // --- General rules ---
  ...eslint.custom,

  // --- Prevent Prettier from overriding ESLint ---
  ...eslint.disablePrettier,
];
