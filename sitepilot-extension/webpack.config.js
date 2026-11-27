// const { optimize } = require('webpack');

// import webpack from 'webpack';
const buildPlugins = require('./webpack/webpack.build-plugins.js');
const makeBaseConfig = require('./webpack/webpack.base-config.js');
const {
  APP,
  ENTRY_PATHS,
  ENTRY_DIR_FOLDERS,
} = require('./webpack/utils/constants.js');
const BuildTimePlugin = require('./webpack/plugins/build-time-plugin.js');

const baseOutput = {
  rootDir: __dirname,
  mode: 'production',
  name: ENTRY_DIR_FOLDERS.MAIN,
  entries: [ENTRY_PATHS.MAIN],
  styleOptions: {},
  enableAssetsRule: true,
  isAnalyze: false,
};

module.exports = [
  makeBaseConfig({
    ...baseOutput,
    name: ENTRY_DIR_FOLDERS.MAIN,
    styleOptions: {
      attributes: { [APP.STYLE_NAME]: true },
      insert: require.resolve('./webpack/loaders/shadow-dom-style-injector.js'),
    },
    buildPlugins: [...buildPlugins(__dirname), new BuildTimePlugin()],
  }),
  makeBaseConfig({
    ...baseOutput,
    name: ENTRY_DIR_FOLDERS.POPUP,
    entries: [ENTRY_PATHS.POPUP],
  }),
  makeBaseConfig({
    ...baseOutput,
    name: ENTRY_DIR_FOLDERS.OPTIONS,
    entries: [ENTRY_PATHS.OPTIONS],
  }),
  makeBaseConfig({
    ...baseOutput,
    name: ENTRY_DIR_FOLDERS.SIDE_PANEL,
    entries: [ENTRY_PATHS.SIDE_PANEL],
  }),
  makeBaseConfig({
    ...baseOutput,
    name: ENTRY_DIR_FOLDERS.BACKGROUND,
    entries: [ENTRY_PATHS.BACKGROUND],
  }),
  makeBaseConfig({
    ...baseOutput,
    name: ENTRY_DIR_FOLDERS.CONTENT,
    entries: [ENTRY_PATHS.CONTENT],
  }),
  makeBaseConfig({
    ...baseOutput,
    name: ENTRY_DIR_FOLDERS.WEB_SERVICE,
    styleOptions: null,
    entries: [ENTRY_PATHS.WEB_SERVICE],
  }),
];
