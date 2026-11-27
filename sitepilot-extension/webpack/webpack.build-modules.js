// build-modules.js
const {
  tsLoader,
  svgRule,
  esbuildLoaderTS,
  esbuildLoaderTSX,
} = require('./utils/constants.js');
const { makeCssLoaders, makeAssetsRule } = require('./utils/utils.js');

// Rules for loaders will be described here
module.exports = (rootDir, styleOptions = null, enableAssetsRule = true) => {
  // check production mode
  const isProduction = process.env.NODE_ENV === 'production';
  // console.log(
  //   isProduction
  //     ? 'Production mode: Using ts-loader'
  //     : 'Development mode: Using esbuild-loader'
  // );
  const rules = [];
  if (isProduction) {
    rules.push(tsLoader);
  } else {
    // Use esbuild-loader in non-production mode to speed up builds
    rules.push(esbuildLoaderTS);
    rules.push(esbuildLoaderTSX);
  }

  // Add style options if provided
  if (styleOptions) {
    rules.push({
      test: /\.(scss|css)$/i,
      use: makeCssLoaders(styleOptions),
    });
  }

  // Add assets rule if enabled
  if (enableAssetsRule) {
    rules.push(svgRule, makeAssetsRule(rootDir));
  }

  return { rules };
};
