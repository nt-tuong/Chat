// removePlugin.js
var path = require('path');
const RemovePlugin = require('remove-files-webpack-plugin');

module.exports = (rootDir) =>
  new RemovePlugin({
    before: {
      root: path.resolve(rootDir, 'extension'),
      test: [
        {
          folder: './public',
          method: () => true,
          recursive: true,
        },

        {
          folder: './', // Xóa mọi thứ trong thư mục gốc của `extension`
          method: () => true,
          recursive: true,
        },
      ],
    },
  });
