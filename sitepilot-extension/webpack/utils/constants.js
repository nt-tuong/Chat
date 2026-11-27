const path = require('path');

const MAIN_NAME = 'main';
const INDEX_FILE_NAME = 'index';

const APP = {
  PREFIX: 'gunouta',

  STYLE_NAME: 'gunouta-style',

  MAIN_APP_ID: 'gunouta-main-app',
  SIDE_PANEL_ID: 'gunouta-side-panel',
};

const ENTRY_DIR_FOLDERS = {
  MAIN: 'main',
  POPUP: 'popup',
  OPTIONS: 'options',
  CONTENT: 'content',
  BACKGROUND: 'background',
  SIDE_PANEL: 'sidePanel',
  WEB_SERVICE: 'webService',
};

const MANIFEST_FILE = 'manifest.json';
const OUTPUT_PATH = 'extension';
const ENTRY_DIR = './src/app';
const TS_CONFIG_PATH = './tsconfig.json';
const EXTENSIONS = ['.js', '.ts', '.tsx'];
const ALIAS = {
  '@': path.resolve(__dirname, 'src'),
  '@components': path.resolve(__dirname, 'src/components'),
  '@utils': path.resolve(__dirname, 'src/utils'),
  '@hooks': path.resolve(__dirname, 'src/hooks'),
  '@styles': path.resolve(__dirname, 'src/styles'),
  '@assets': path.resolve(__dirname, 'src/assets'),
};

const ENTRY_PATHS = {
  MAIN: './src/app/main/index.tsx', // bundle main

  POPUP: './src/app/popup/index.tsx', // bundle popup
  OPTIONS: './src/app/options/index.tsx', // bundle options
  SIDE_PANEL: './src/app/sidePanel/index.tsx', // bundle side panel

  BACKGROUND: './src/app/background/service_worker.ts', // bundle background

  CONTENT: './src/app/content/content.js', // bundle content
  WEB_SERVICE: './src/app/content/web_service.js', // bundle web service
};

const OUTPUT_NAME_FILE = '[name].bundle.js';

// Quy tắc đặt tên
// Rules for naming
const RULE = {
  CAMEL: 'CamelCase',
  PASCAL: 'PascalCase',
  SNAKE: 'snake_case',
  UPPER_SNAKE: 'UPPER_SNAKE_CASE',
  KEBAB: 'kebab-case',
  TRAIN: 'Train-Case',
  DOT: 'dot.case',
  PATH: 'path/case',
};
// Regular expressions
const REGEX = {
  CAMEL: /^[a-z]+([A-Z][a-z0-9]+)*$/,
  PASCAL: /^[A-Z][a-z0-9]+([A-Z][a-z0-9]+)*$/,
  SNAKE: /^[a-z]+(_[a-z0-9]+)*$/,
  UPPER_SNAKE: /^[A-Z]+(_[A-Z0-9]+)*$/,
  KEBAB: /^[a-z]+(-[a-z0-9]+)*$/,
  TRAIN: /^[A-Z][a-z0-9]+(-[A-Z][a-z0-9]+)*$/,
  DOT: /^[a-z]+(\.[a-z0-9]+)*$/,
  PATH: /^[a-z]+(\/[a-z0-9]+)*$/,
};

const tsLoader = {
  test: /\.tsx?$/,
  exclude: /node_modules/,
  use: [
    {
      loader: 'ts-loader',
      options: {
        // transpileOnly: true,
        compilerOptions: {
          noEmit: false,
        },
        onlyCompileBundledFiles: true,
      },
    },
  ],
};

const esbuildLoaderTS = {
  test: /\.ts$/,
  exclude: /node_modules/,
  loader: 'esbuild-loader',
  options: {
    loader: 'ts',
    target: 'es2017',
    // tsconfigRaw: require(path.resolve(__dirname, '../../tsconfig.json')),
  },
};

const esbuildLoaderTSX = {
  test: /\.tsx$/,
  exclude: /node_modules/,
  loader: 'esbuild-loader',
  options: {
    loader: 'tsx',
    target: 'es2017',
    jsx: 'automatic',
    // tsconfigRaw: require(path.resolve(__dirname, '../../tsconfig.json')),
  },
};

const svgRule = { test: /\.svg$/, loader: 'svg-inline-loader' };

module.exports = {
  APP,
  RULE,
  ENTRY_DIR_FOLDERS,
  MAIN_NAME,
  INDEX_FILE_NAME,
  ENTRY_DIR,
  MANIFEST_FILE,
  OUTPUT_PATH,
  TS_CONFIG_PATH,
  EXTENSIONS,
  ALIAS,
  ENTRY_PATHS,
  OUTPUT_NAME_FILE,
  REGEX,
  tsLoader,
  esbuildLoaderTS,
  esbuildLoaderTSX,
  svgRule,
};
