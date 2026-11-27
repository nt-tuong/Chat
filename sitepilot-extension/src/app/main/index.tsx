import { createRoot } from 'react-dom/client';
import MainApp from './pages/MainApp';
import { APP } from '@/constants/app';

// styles
import '@/styles/global.css';
// import '@/styles/main.scss';
// import '@/styles/common/common.css';

const _myInitCode = () => {
  const rootElement = document.createElement('div');
  rootElement.id = APP.MAIN_APP_ID;
  document.documentElement.appendChild(rootElement);

  // Create Shadow DOM
  const shadowRoot = rootElement.attachShadow({ mode: 'open' });
  const root = createRoot(shadowRoot);
  root.render(<MainApp />);
};

if (document.readyState !== 'loading') {
  let isLoaded = false;
  window.addEventListener('load', () => {
    if (!isLoaded) {
      _myInitCode();
      isLoaded = true;
    }
  });
} else {
  document.addEventListener('DOMContentLoaded', function () {
    _myInitCode();
  });
}
