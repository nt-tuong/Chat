import { Suspense, useEffect, useLayoutEffect, useRef } from 'react';

// Components
import Element from '../Element';

// styles
import styles from '@/styles/entries/main/index.module.css';

// background
import { Site, type ISiteMessage } from '@/app/background/service_worker';

// instances
import { inputDeviceManager } from '@/utils/HTML/InputDeviceManager';
import { ServiceWorker } from '@/utils/Service-Worker';
import { instanceShadowRoot } from '@/utils/HTML/ShadowRootManager';

interface IMainAppProps {
  shadowRoot?: ShadowRoot;
}

const MainApp = ({ shadowRoot }: IMainAppProps) => {
  // ==========================================================================
  // #region Variables
  const countTemp = useRef<number>(0);
  const portConnectedRef = useRef<chrome.runtime.Port | null>(null);
  const divAppRef = useRef<HTMLElement | null>(null);

  // #endregion

  // ==========================================================================
  // #region Methods
  const connectToServiceWorker = async () => {
    console.log('connectToServiceWorker');
    const onMsgCallback = (response: ISiteMessage) => {
      console.log('onMsgCallback', response);

      // if (isInitRef.current) {
      //   isInitRef.current = false;
      // }
      // // Receive data from Web page (COUIX_PJ-2797)
      // //  Handle message from external website
      // if (response.fromSite === Site.EXTERNAL) {
      //   const communicateState: CommunicateState = {
      //     from: Site.EXTERNAL,
      //     state: response.data,
      //     isSync: response.isSync,
      //   };
      //   onHandleMessage(communicateState);
      //   return;
      // }
      // // Check the flag - if set, block flow guide sync
      // if (
      //   stopFlowGuideFromReloadRef.current &&
      //   response.data.flowGuidePreviewData
      // ) {
      //   response.data.flowGuidePreviewData = null;
      //   setIsPreviewGuide(false);
      //   isPreviewGuideRef.current = false;
      //   stopFlowGuideFromReloadRef.current = false;
      // }
      // const communicateState: CommunicateState = {
      //   from: Site.SIDE_PANEL,
      //   state: response.data,
      //   isSync: response.isSync,
      // };
      // // update current tab info when there's a signal from SW
      // const mainCurrentTabInfo = response.data.mainCurrentTabInfo;
      // if (mainCurrentTabInfo) {
      //   setTabInfo({
      //     name: mainCurrentTabInfo.name,
      //     url: mainCurrentTabInfo.url,
      //   });
      // } else if (response.isSync && response.data.isSignIn) {
      //   setIsGettingMemoAndMaskList(true);
      // }
      // setMessageState(communicateState);
    };
    const onConnected = (port: chrome.runtime.Port) => {
      console.log('onConnected > port', port);
      portConnectedRef.current = port;
      // ServiceWorker.sendMessageFrom(Site.MAIN, port, {}, true);
    };
    // ServiceWorker.connect(Site.MAIN, onMsgCallback, onConnected).then(
    //   (port) => {
    //     onConnected(port);
    //   },
    // );

    ServiceWorker.connect(Site.MAIN, onMsgCallback, onConnected).then(
      (port) => {
        onConnected(port);
      },
    );
  };
  // #endregion

  // ==========================================================================
  // #region Init
  // #endregion

  // ==========================================================================
  // #region Events
  // #endregion

  // ==========================================================================
  // #region Side Effects
  useLayoutEffect(() => {
    // Your layout effect logic here
    console.log('MainPage layout effect');
    connectToServiceWorker();
  }, []);

  useEffect(() => {
    // Your effect logic here
    console.log('MainPage mounted');

    return () => {
      inputDeviceManager.detach();
    };
  }, []);

  useEffect(() => {
    // Create the event
    const event = new CustomEvent('onExtensionRenderComplete');

    // Dispatch/Trigger/Fire the event
    document.dispatchEvent(event);
  }, [shadowRoot]);
  // #endregion

  const sendMessage = () => {
    ServiceWorker.sendMessageFrom(Site.MAIN, portConnectedRef.current, {
      message: 'Hello from MainApp to SidePanel',
    });
  };

  // ==========================================================================
  return (
    <>
      <Suspense fallback={<div>Loading...</div>}>
        <div
          ref={(el) => {
            divAppRef.current = el;
            instanceShadowRoot.setDivApp(el);
          }}
          className={styles.gunoutaMainApp}>
          <Element />
          <button
            onClick={() => {
              sendMessage();
            }}
          >
            Send Message
          </button>
        </div>
      </Suspense>
    </>
  );
};

export default MainApp;
