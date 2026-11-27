// copyPlugin.js
var path = require('path');
const CopyPlugin = require('copy-webpack-plugin');

module.exports = (rootDir) =>
  new CopyPlugin({
    patterns: [
      {
        from: './public/index.html', // Đường dẫn đến file `index.html` nguồn
        to: path.resolve(rootDir, 'extension/index.html'), // Đường dẫn đích trong thư mục build
        noErrorOnMissing: true,
      },
      {
        from: './public/popup/index.html', // Đường dẫn đến file `popup/index.html` nguồn
        to: path.resolve(rootDir, 'extension/popup/index.html'), // Đường dẫn đích trong thư mục build
        noErrorOnMissing: true,
      },
      {
        from: './public/options/index.html', // Đường dẫn đến file `options/index.html` nguồn
        to: path.resolve(rootDir, 'extension/options/index.html'), // Đường dẫn đích trong thư mục build
        noErrorOnMissing: true,
      },
      {
        from: './public/sidePanel/index.html', // Đường dẫn đến file `sidePanel/index.html` nguồn
        to: path.resolve(rootDir, 'extension/sidePanel/index.html'), // Đường dẫn đích trong thư mục build
        noErrorOnMissing: true,
      },
      {
        from: './public/manifest.json', // Đường dẫn đến file `manifest.json` nguồn
        to: path.resolve(rootDir, 'extension/manifest.json'), // Đường dẫn đích trong thư mục build
        noErrorOnMissing: true,
      },
      {
        // icons
        from: './src/assets/icons',
        to: path.resolve(rootDir, 'extension/assets/icons'),
        noErrorOnMissing: true,
      },
      {
        // images
        from: './src/assets/images',
        to: path.resolve(rootDir, 'extension/assets/images'),
        noErrorOnMissing: true,
      },
    ],
  });
