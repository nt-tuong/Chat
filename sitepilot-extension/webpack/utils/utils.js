var path = require('path');
const readline = require('readline');
const {
  RULE,
  MAIN_NAME,
  ENTRY_DIR_FOLDERS,
  INDEX_FILE_NAME,
  ENTRY_DIR,
} = require('./constants.js');

// Hàm chuyển đổi chuỗi theo quy tắc đặt tên
// Function to convert string based on naming rules
function convertCase(fileName, type = RULE.CAMEL) {
  // B1: Tách chuỗi camelCase/PascalCase -> mảng từ
  const words = fileName
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2') // abcDef -> abc Def
    .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2') // ABCDef -> ABC Def
    .split(/[\s_\-]+/) // cắt bởi space, _, -
    .map((w) => w.toLowerCase())
    .filter(Boolean);

  // e.g service_worker
  // console.log(convertCase("serviceWorker", "snake"));        // service_worker
  // console.log(convertCase('serviceWorker', 'kebab'));        // service-worker
  // console.log(convertCase('serviceWorker', 'pascal'));       // ServiceWorker
  // console.log(convertCase('serviceWorker', 'camel'));        // serviceWorker
  // console.log(convertCase('serviceWorker', 'upper_snake'));  // SERVICE_WORKER
  // console.log(convertCase('serviceWorker', 'train'));        // Service-Worker
  // console.log(convertCase('serviceWorker', 'dot'));          // service.worker
  // console.log(convertCase('serviceWorker', 'path'));         // service/worker

  switch (type) {
    case RULE.CAMEL:
      return words
        .map((w, i) => (i === 0 ? w : w[0].toUpperCase() + w.slice(1)))
        .join('');

    case RULE.PASCAL:
      return words.map((w) => w[0].toUpperCase() + w.slice(1)).join('');

    case RULE.SNAKE:
      return words.join('_');

    case RULE.UPPER_SNAKE:
      return words.join('_').toUpperCase();

    case RULE.KEBAB:
      return words.join('-');

    case RULE.TRAIN:
      return words.map((w) => w[0].toUpperCase() + w.slice(1)).join('-');

    case RULE.DOT:
      return words.join('.');

    case RULE.PATH:
      return words.join('/');

    default:
      throw new Error('Unknown case type: ' + type);
  }
}

function generateFileName(parsed) {
  // ---- QUY TẮC ĐẶT TÊN (Key) ----
  // Lấy thư mục chứa file
  // Get directory
  const dir = parsed.dir; // ./src/app/contentScript
  let name = convertCase(parsed.name, RULE.SNAKE);

  // Check if the name is the index file
  //  transfer name to 'main'
  if (name.toLowerCase() === INDEX_FILE_NAME) {
    name = MAIN_NAME;
  }

  // Kiểm tra có chứa thư mục "sidePanel" không
  // Check if the directory contains "sidePanel"
  if (dir.includes(ENTRY_DIR_FOLDERS.SIDE_PANEL)) {
    name = `${ENTRY_DIR_FOLDERS.SIDE_PANEL}/${name}`;
  }

  // Kiểm tra có chứa thư mục "content" không
  // Check if the directory contains "content"
  if (dir.includes(ENTRY_DIR_FOLDERS.CONTENT)) {
    name = `${ENTRY_DIR_FOLDERS.CONTENT}/${name}`;
  }

  if (dir.includes(ENTRY_DIR_FOLDERS.BACKGROUND)) {
    name = `${ENTRY_DIR_FOLDERS.BACKGROUND}/${name}`;
  }

  if (dir.includes(ENTRY_DIR_FOLDERS.OPTIONS)) {
    name = `${ENTRY_DIR_FOLDERS.OPTIONS}/${name}`;
  }

  if (dir.includes(ENTRY_DIR_FOLDERS.POPUP)) {
    name = `${ENTRY_DIR_FOLDERS.POPUP}/${name}`;
  }

  return name;
}

function generateEntries(_entries = []) {
  // Tìm tất cả các file .js, .ts, .tsx trong thư mục ./src/app và các thư mục con của nó
  // const files = glob.sync('./src/app/**/*.{js,ts,tsx}');
  const entries = {};

  _entries.forEach((entry) => {
    const rel = path.relative(`${ENTRY_DIR}`, entry);
    const parsed = path.parse(rel); // { dir: "content", name: "web_service", ext: ".js" }

    const name = generateFileName(parsed);
    entries[name] = entry;
  });

  return entries;
}

function makeAssetsRule(rootDir) {
  return {
    test: /\.(svg|png|jpg|jpeg|gif)$/,
    use: {
      loader: 'file-loader',
      options: {
        context: path.resolve(rootDir, 'src/'), // giữ nguyên cấu trúc thư mục bên trong thư mục src
        name: '[path][name].[ext]',
      },
    },
  };
}

function makeCssLoaders(styleOptions = {}) {
  return [
    {
      loader: 'style-loader', // Sử dụng các loader để xử lý file
      options: {
        injectType: 'singletonStyleTag',
        ...styleOptions,
      },
    },
    {
      loader: 'css-loader',
      options: {
        modules: {
          exportGlobals: true,
          localIdentName: '[name]__[local]--[hash:base64:5]',
          auto: (resourcePath) => /\.module\.(css|scss)$/i.test(resourcePath),
          namedExport: false,
          // mode: 'local',
          // localIdentContext: path.resolve(__dirname, 'src'),
          // localIdentHashSalt: 'my-custom-hash',
          // namedExport: false,
          // exportLocalsConvention: 'as-is',
          // exportOnlyLocals: false,
          // getJSON: ({ resourcePath, imports, exports, replacements }) => {},
        },
      },
    },
    { loader: 'postcss-loader' },
    // {
    //   loader: 'sass-loader',
    //   options: {
    //     implementation: require('sass'),
    //     sourceMap: true,
    //     sassOptions: {
    //       includePaths: [path.resolve(__dirname, 'src/styles')],
    //     },
    //   },
    // },
  ];
}

/**
 * Xử lý câu trả lời của người dùng
 * @param {string} question - Câu hỏi cần hỏi
 * @returns {Promise<string>} - Câu trả lời đã xử lý
 */
async function confirmQuestion(question) {
  // Tạo interface để đọc câu trả lời từ người dùng
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim().toLowerCase()); // Trả về câu trả lời đã xử lý
    });
  });
}

/**
 * Hỏi câu hỏi và trả về câu trả lời
 * @param {*} question
 * @param {*} defaultYes
 * @returns
 */
async function askQuestion(question) {
  while (true) {
    const answer = await confirmQuestion(question);
    if (answer === 'y' || answer === 'yes') {
      return true;
    }
    if (answer === 'n' || answer === 'no') {
      return false;
    }
    console.log('Please enter Y or N!');
  }
}

module.exports = {
  convertCase,
  generateEntries,
  makeAssetsRule,
  makeCssLoaders,
  askQuestion,
};
