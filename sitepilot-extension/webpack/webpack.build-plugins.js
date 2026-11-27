// build-plugins.js
const path = require('path');
const CopyPlugin = require('./plugins/copy-plugin.js');
const RemovePlugin = require('./plugins/remove-plugin.js');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const ForkTsCheckerWebpackPlugin = require('fork-ts-checker-webpack-plugin');

module.exports = (rootDir, mode) => {
  // check production mode
  const plugins = [
    // RemovePlugin(rootDir), // Xóa thư mục build trước khi tạo mới
    CopyPlugin(rootDir), // Sao chép các file tĩnh vào thư mục build
    new MiniCssExtractPlugin(),
  ];

  // non-production mode TypeScript type checking
  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) {
    plugins.push(
      new ForkTsCheckerWebpackPlugin({
        // async: false, // Set true if you want to not block build
        typescript: {
          configFile: path.resolve(rootDir, './tsconfig.json'),
          diagnosticOptions: {
            semantic: true,
            syntactic: true,
          },
        },
      }),
    );
  }

  return plugins;
};
