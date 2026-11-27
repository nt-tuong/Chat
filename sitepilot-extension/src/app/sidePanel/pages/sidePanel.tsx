import { Suspense, useEffect, useLayoutEffect, useRef } from 'react';

// Pages
import LoginPage from '@/app/sidePanel/pages/login';

// Css
import '@/styles/common/base.css';
import '@/styles/common/atoms.css';
import '@/styles/common/common.css';

// background
import { Site, type ISiteMessage } from '@/app/background/service_worker';

// Instances
import { ServiceWorker } from '@/utils/Service-Worker';

export default function SidePanelPage() {
  // ==========================================================================
  // #region Variables
  const countTemp = useRef<number>(0);
  const portConnectedRef = useRef<chrome.runtime.Port | null>(null);

  // #endregion

  // ==========================================================================
  // #region Init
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

    ServiceWorker.connect(Site.SIDE_PANEL, onMsgCallback, onConnected).then(
      (port: chrome.runtime.Port) => {
        onConnected(port);
      },
    );
  };
  // #endregion

  // ==========================================================================
  // #region Events
  // #endregion

  // ==========================================================================
  // #region Side Effects
  useLayoutEffect(() => {
    // Your layout effect logic here
    console.log('SidePanelPage layout effect');
    connectToServiceWorker();
  }, []);

  useEffect(() => {
    // Your effect logic here
    console.log('SidePanelPage mounted');
  }, []);

  // #endregion

  // const sendMessage = () => {
  //   ServiceWorker.sendMessageFrom(
  //     Site.MAIN,
  //     mainPanelPortConnectedRef.current,
  //     {},
  //     true,
  //   );
  // };

  // ==========================================================================
  return (
    <>
      <Suspense fallback={<div>Loading...</div>}>
        <LoginPage />
      </Suspense>
    </>
  );
}
