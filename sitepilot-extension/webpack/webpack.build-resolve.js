// build-resolve.js
const TsconfigPathsPlugin = require('tsconfig-paths-webpack-plugin');
const { TS_CONFIG_PATH, EXTENSIONS } = require('./utils/constants.js');

// Xác định các phần mở rộng mà Webpack sẽ tự động tìm kiếm khi bạn import các module.
//  Ở đây, Webpack sẽ tự động nhận diện các file có đuôi .tsx, .ts, và .js.
module.exports = {
  plugins: [
    new TsconfigPathsPlugin({
      configFile: TS_CONFIG_PATH, // Webpack đọc alias trực tiếp từ đây
    }),
  ],
  extensions: EXTENSIONS,
};
