// build-output.js
const path = require('path');
const { OUTPUT_NAME_FILE, OUTPUT_PATH } = require('./utils/constants.js');

module.exports = (rootDir) => ({
  filename: (pathData) => {
    // const name = pathData.chunk.name;

    // // Nếu entry là từ contentScript thì bỏ vào thư mục content_script
    // if (/(web_service|content_script)/.test(name)) {
    //   return `content_script/[name].bundle.js`;
    // }

    // // . File [name].bundle.js sẽ được xuất ra thư mục extension.
    return OUTPUT_NAME_FILE;
  },
  path: path.resolve(rootDir, OUTPUT_PATH), // Path được cấu hình là cùng thư mục với path để hỗ trợ khi sử dụng các đường dẫn tương đối.
});
