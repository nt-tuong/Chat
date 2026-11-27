// webpack.base-config.js
const Dotenv = require('dotenv-webpack');
const resolve = require('./webpack.build-resolve.js');
const buildEntries = require('./webpack.build-entries.js');
const buildOutput = require('./webpack.build-output.js');
const buildModules = require('./webpack.build-modules.js');

const SingleSuccessPlugin = require('./plugins/single-success-plugin.js');
const FailFastPlugin = require('./plugins/fail-fast-plugin.js');

const { EsbuildPlugin } = require('esbuild-loader');
const { BundleAnalyzerPlugin } = require('webpack-bundle-analyzer');

module.exports = function makeBaseConfig(options) {
  const {
    rootDir,
    mode = 'development',
    entries = [],
    styleOptions = null,
    enableAssetsRule = true,
    buildPlugins = [],

    // Bundle Analyze config
    name = 'default',
    isAnalyze = false,
    analyzerOptions = {},
  } = options || {};

  const isProd = mode === 'production';

  // ---------- Build core parts ----------
  const entry = buildEntries(entries); // Hàm tạo các entry points động
  const output = buildOutput(rootDir); // Xác định nơi và tên của file đầu ra
  const modules = buildModules(rootDir, styleOptions, enableAssetsRule); // Cấu hình các loaders cho Webpack

  // ---------- Analyzer default options ----------
  const defaultAnalyzerOptions = {
    analyzerMode: 'static',
    openAnalyzer: false,
    reportFilename: `bundle-report-${name}-${mode}.html`,
  };

  const plugins = [
    new Dotenv(),
    new FailFastPlugin(),
    new SingleSuccessPlugin(),

    ...buildPlugins,

    // Bundle analyzer
    isAnalyze &&
      new BundleAnalyzerPlugin({
        ...defaultAnalyzerOptions,
        ...analyzerOptions,
      }),
  ].filter(Boolean);

  return {
    name,

    context: rootDir,
    mode: mode,
    entry,
    output,
    stats: 'errors-warnings',
    resolve,
    module: modules,
    plugins,

    // cache: {
    //   type: 'filesystem',
    //   // cacheDirectory: path.resolve(rootDir, '.webpack-cache'),
    // },

    // externals: [
    //   {
    //     // String
    //     react: "React", // Khai báo react ở dạng UMD (universal module definition)
    //     "react-dom": "ReactDOM",
    //     // Object
    //     lodash: {
    //       commonjs: "lodash",
    //       amd: "lodash",
    //       root: "_", // indicates global variable
    //     },
    //     // [string]
    //     subtract: ["./math", "subtract"],
    //   },
    //   // Function
    //   function ({ context, request }, callback) {
    //     if (/^yourregex$/.test(request)) {
    //       return callback(null, "commonjs " + request);
    //     }
    //     callback();
    //   },
    //   // Regex
    //   /^(jquery|\$)$/i,
    // ],
    optimization: {
      //   minimizer: [
      //     // For webpack@5 you can use the `...` syntax to extend existing minimizers (i.e. `terser-webpack-plugin`), uncomment the next line
      //     // `...`,
      //     new CssMinimizerPlugin(),
      //   ],
      minimize: isProd,
      usedExports: true,
      sideEffects: true,
      splitChunks: false,
      minimizer: [
        new EsbuildPlugin({
          target: 'es2015',
          css: false,
        }),
      ],
    },
  };
};
