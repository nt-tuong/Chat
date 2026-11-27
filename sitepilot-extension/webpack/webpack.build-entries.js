// build-entries.js
// const glob = require('glob');
const { generateEntries } = require('./utils/utils.js');

module.exports = (entry) => {
  return {
    // Sử dụng hàm generateEntries để tạo các entry points động
    ...generateEntries(entry),
  };
};
