import React from 'react';
import './App.css';
import GPreventFocusOut from '@/components/common/PreventFocusOut';

function App() {
  const logo = require('./assets/icons/logo.svg');
  // useEffect(() => {
  //   console.log("Hello App extension!!!");
  // }, []);

  // document.querySelectorAll("shadow-host-selector").forEach((host) => {
  //   const shadowRoot = host.shadowRoot;
  //   console.log("shadow", shadowRoot);
  //   if (shadowRoot) {
  //     shadowRoot.querySelectorAll("*").forEach((element: any) => {
  //       const originalFocus = element.focus;
  //       Object.defineProperty(element, "focus", {
  //         value: function (...args: []) {
  //           const activeElement = document.activeElement;
  //           if (activeElement && !element.contains(activeElement)) {
  //             console.log("Preventing focus out in shadow root!");
  //             return;
  //           }
  //           return originalFocus.apply(this, args);
  //         },
  //       });
  //     });
  //   }
  // });

  // document.addEventListener("focusin", (event: any) => {
  //   console.log(33);
  //   // Nếu phần tử đang được focus không phải là phần tử của bạn
  //   console.log("Preventing focus out with event listener!");
  //   event.stopPropagation(); // Ngăn chặn sự kiện tiếp tục
  //   event.stopImmediatePropagation(); // Ngăn chặn sự kiện tiếp tục
  // });

  return (
    <GPreventFocusOut>
      <div className='App'>
        <div className='App-header'>
          <img src={logo} className='App-logo' alt='logo' />
          <p>Hello plugin</p>
          <input type='text' onFocus={() => console.log('focusin')} />
          <a
            className='App-link'
            href='https://reactjs.org'
            target='_blank'
            rel='noopener noreferrer'
          >
            Learn React
          </a>
        </div>
      </div>
    </GPreventFocusOut>
  );
}

export default App;
