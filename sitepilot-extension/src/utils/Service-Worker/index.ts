import { ServiceWorkerMessage, Site } from '@/app/background/core/constants';
import { ISiteMessage, MessageData } from '@/app/background/core/type';
import { generatePortName } from '@/app/background/messaging/messageDeliverer';

/**
 * ### Handle connect with chrome service worker
 */
export const ServiceWorker = (function ServiceWorker() {
  let sidePanelWindowId: number | null = null;

  /**
   * Connect to service worker
   * @param siteConnect (SIDE_PANEL or MAIN)
   * @param responseCallback - callback when message received
   * @returns
   */
  function connect(
    siteConnect: Site,
    responseCallback: (response: ISiteMessage) => void,
    onReconnect?: (port: chrome.runtime.Port) => void,
  ) {
    function connectToServiceWorker(portName: string) {
      // connect to background
      const port = chrome?.runtime?.connect({ name: portName });

      // if disconnect then reconnect
      port.onDisconnect.addListener(async () => {
        const port = await connect(siteConnect, responseCallback, onReconnect);
        onReconnect && onReconnect(port);
      });

      // add listener when message came
      port.onMessage.addListener((response) => {
        responseCallback(response);
      });

      return port;
    }

    return new Promise<chrome.runtime.Port>((resolve, reject) => {
      try {
        chrome?.runtime?.sendMessage(
          {
            from: ServiceWorkerMessage.GET_WINDOW_ID,
          },
          function (response) {
            console.log('connectToServiceWorker > response', response);
            if (response) {
              const windowId = Number(response.data);

              if (siteConnect == Site.SIDE_PANEL) {
                sidePanelWindowId = windowId;
              }

              const portName = generatePortName(siteConnect, windowId);
              const port = connectToServiceWorker(portName);
              resolve(port);
            } else {
              reject(null);
            }
          },
        );
      } catch (error) {
        console.error('connect > error', error);
        onExtensionReload();
      }
    });
  }

  // /**
  //  * Send data to background and redirect to url
  //  * @param data
  //  * @returns
  //  */
  // function sendReturnData<T>(data: T) {
  //   return new Promise<T>((resolve) => {
  //     try {
  //       chrome?.runtime?.sendMessage(
  //         {
  //           from: ServiceWorkerMessage.PLUGIN,
  //           data: data,
  //         },
  //         function (response) {
  //           if (
  //             response &&
  //             response.status.toUpperCase() == 'Ok'.toUpperCase()
  //           ) {
  //             if (response && response.data) {
  //               resolve(response.data);
  //             }
  //           }
  //         },
  //       );
  //     } catch (error) {
  //       onExtensionReload();
  //     }
  //   });
  // }

  // /**
  //  * Update background's data
  //  * @param data
  //  * @returns background's data updated
  //  */
  // function updateData<T>(data: T) {
  //   return new Promise<T>((resolve) => {
  //     try {
  //       chrome?.runtime?.sendMessage(
  //         {
  //           from: ServiceWorkerMessage.UPDATE,
  //           data: data,
  //         },
  //         function (response) {
  //           if (
  //             response &&
  //             response.status.toUpperCase() == 'Ok'.toUpperCase()
  //           ) {
  //             if (response && response.data) {
  //               resolve(response.data);
  //             }
  //           }
  //         },
  //       );
  //     } catch (error) {
  //       onExtensionReload();
  //     }
  //   });
  // }

  // /**
  //  * Get background's data
  //  * @param responseCallBack
  //  * @param deleteFlag delete received background's data or not -optional
  //  * @returns background's data
  //  */
  // function receiveData<T>(
  //   responseCallBack: (data: T, isReady: boolean) => void,
  //   deleteFlag = false,
  // ) {
  //   return new Promise<T>(() => {
  //     chrome?.runtime?.sendMessage(
  //       {
  //         from: ServiceWorkerMessage.RECEIVE,
  //         deleteFlag: deleteFlag,
  //       },
  //       function (response) {
  //         if (response) {
  //           responseCallBack(response.data, response.isReady ?? false);
  //         }
  //       },
  //     );
  //   });
  // }

  // function isReloadExtErr(err: unknown) {
  //   if (
  //     typeof err == 'string' &&
  //     err.toString().includes('Extension context invalidated')
  //   ) {
  //     return true;
  //   }
  //   return false;
  // }

  // /**
  //  * Check if background is active or not
  //  * @param data
  //  * @param responseCallBack
  //  */
  // async function isServiceWorkerActive<T>(
  //   data: T,
  //   responseCallBack: (
  //     result: { isReady: boolean; isUpdated: boolean } & T,
  //   ) => void,
  // ) {
  //   const result = {
  //     isReady: false,
  //     isUpdated: false,
  //     ...data,
  //   };
  //   try {
  //     await chrome?.runtime?.sendMessage({
  //       from: ServiceWorkerMessage.IS_ACTIVE,
  //     });
  //     result.isReady = true;
  //     result.isUpdated = true;
  //   } catch (err) {
  //     if (isReloadExtErr(err)) result.isReady = true;
  //   } finally {
  //     responseCallBack(result);
  //   }
  // }

  // /**
  //  * Send data to background
  //  * @param data
  //  * @returns background's data
  //  */
  // function sendData<T>(data: T) {
  //   return new Promise<T>((resolve) => {
  //     try {
  //       chrome?.runtime?.sendMessage(
  //         {
  //           from: ServiceWorkerMessage.SEND,
  //           data: data,
  //         },
  //         function (response) {
  //           if (
  //             response &&
  //             response.status.toUpperCase() == 'Ok'.toUpperCase()
  //           ) {
  //             if (response && response.data) {
  //               resolve(response.data);
  //             }
  //           }
  //         },
  //       );
  //     } catch (error) {
  //       onExtensionReload();
  //     }
  //   });
  // }
  // /**
  //  * Get window id
  //  * @returns tab id
  //  */
  // function getWindowId() {
  //   return new Promise<number>((resolve) => {
  //     try {
  //       chrome?.runtime?.sendMessage(
  //         { from: ServiceWorkerMessage.GET_WINDOW_ID },
  //         function (response) {
  //           if (response) {
  //             if (!response.data && sidePanelWindowId) {
  //               resolve(sidePanelWindowId);
  //             } else {
  //               resolve(response.data);
  //             }
  //           }
  //         },
  //       );
  //     } catch (error) {
  //       onExtensionReload();
  //     }
  //   });
  // }

  // /**
  //  * Open side panel
  //  */
  // async function openSidePanel(isOpenFromCMS = false, hasLoading = false) {
  //   return new Promise<string>((resolve) => {
  //     try {
  //       chrome?.runtime?.sendMessage(
  //         {
  //           from: ServiceWorkerMessage.OPEN_SIDE_PANEL,
  //           isOpenFromCMS,
  //           hasLoading,
  //         },
  //         function (response) {
  //           if (response) {
  //             resolve(response.data);
  //           }
  //         },
  //       );
  //     } catch (error) {
  //       onExtensionReload();
  //     }
  //   });
  // }

  // /**
  //  * Close side panel
  //  */
  // async function closeSidePanel(isPlayGuide = false) {
  //   return new Promise<string>((resolve) => {
  //     try {
  //       chrome?.runtime?.sendMessage(
  //         {
  //           from: isPlayGuide
  //             ? ServiceWorkerMessage.CLOSE_SIDE_PANEL_PLAY_GUIDE
  //             : ServiceWorkerMessage.CLOSE_SIDE_PANEL,
  //         },
  //         function (response) {
  //           if (response) {
  //             resolve(response.data);
  //           }
  //         },
  //       );
  //     } catch (error) {
  //       onExtensionReload();
  //     }
  //   });
  // }

  // /**
  //  * Get Side Panel Current Options
  //  * @returns
  //  */
  // function getSidePanelStatus<T>() {
  //   return new Promise<T>((resolve) => {
  //     try {
  //       chrome?.runtime?.sendMessage(
  //         {
  //           from: ServiceWorkerMessage.GET_SIDE_PANEL_STATUS,
  //         },
  //         function (response) {
  //           if (response) {
  //             resolve(response.data);
  //           }
  //         },
  //       );
  //     } catch (error) {
  //       onExtensionReload();
  //     }
  //   });
  // }

  // /**
  //  * Get current running tab id when open side panel
  //  * @returns tab id
  //  */
  // function getSidePanelWindowId() {
  //   return sidePanelWindowId as number;
  // }

  function sendMessageFrom(
    siteConnect: Site,
    port: chrome.runtime.Port | null,
    message: MessageData,
    isSync = false,
  ) {
    // if (mode === StateMode.SNIPPET) {
    //   return Promise.resolve();
    // }

    return new Promise<void>(function (resolve, reject) {
      try {
        chrome?.runtime?.sendMessage(
          {
            from:
              siteConnect == Site.MAIN
                ? ServiceWorkerMessage.GET_WINDOW_ID
                : ServiceWorkerMessage.GET_SIDE_PANEL_TAB_ID,
          },
          function (response) {
            try {
              if (response) {
                const tabId =
                  siteConnect == Site.SIDE_PANEL && sidePanelWindowId
                    ? sidePanelWindowId
                    : (response.data as number);
                const siteMessage: ISiteMessage = {
                  site: siteConnect,
                  portName: generatePortName(siteConnect, tabId),
                  data: message,
                  windowId: tabId,
                  isSync,
                };
                if (port) port.postMessage(siteMessage);
              }
              resolve();
            } catch (error) {
              reject(error);
            }
          },
        );
      } catch (error) {
        onExtensionReload();
      }
    });
  }

  // /**
  //  * Get current running tab url when open side panel
  //  * @returns tab id
  //  */
  // function getActiveTabUrl() {
  //   return new Promise<string>((resolve) => {
  //     try {
  //       chrome?.runtime?.sendMessage(
  //         {
  //           from: ServiceWorkerMessage.GET_ACTIVE_TAB_URL,
  //         },
  //         function (response) {
  //           if (response) {
  //             resolve(response.data);
  //           }
  //         },
  //       );
  //     } catch (error) {
  //       onExtensionReload();
  //     }
  //   });
  // }

  // function getActiveTabInfo() {
  //   return new Promise<chrome.tabs.Tab>((resolve) => {
  //     try {
  //       chrome?.runtime?.sendMessage(
  //         {
  //           from: ServiceWorkerMessage.GET_ACTIVE_TAB_INFO,
  //         },
  //         function (response) {
  //           if (response) {
  //             resolve(response.data);
  //           }
  //         },
  //       );
  //     } catch (error) {
  //       onExtensionReload();
  //     }
  //   });
  // }

  // async function redirectOnNewTab(
  //   type: string,
  //   targetLocation: string,
  //   checkSpecialPageUrl = true,
  // ) {
  //   const tabInfo = await getActiveTabInfo();
  //   const isSpecialPageUrl =
  //     !checkSpecialPageUrl ||
  //     !tabInfo.url ||
  //     specialPageUrl.some((url) => tabInfo.url?.startsWith(url));
  //   if (tabInfo && isSpecialPageUrl) {
  //     const url = getUrl(targetLocation);
  //     const currentTabUrl = tabInfo.url;
  //     if (
  //       url &&
  //       normalizeUrl(currentTabUrl ?? '') !== normalizeUrl(targetLocation)
  //     ) {
  //       return new Promise<boolean>((resolve) => {
  //         try {
  //           chrome?.runtime?.sendMessage(
  //             {
  //               from: ServiceWorkerMessage.GET_WINDOW_REDIRECTED_DATA,
  //               data: {
  //                 url: url,
  //               },
  //             },
  //             function (_response) {
  //               if (type === 'flowGuide') {
  //                 setWindowFlowGuideRedirectStatus(true);
  //               }
  //               resolve(true);
  //             },
  //           );
  //         } catch (error) {
  //           onExtensionReload();
  //           resolve(false);
  //         }
  //       });
  //     }
  //   }
  //   return Promise.resolve(false);
  // }

  function onExtensionReload() {
    // TODO
    // eventEmitter.emit('onExtensionReload');
  }

  // const fetchApi = (() => {
  //   const handleResponse = async <T>(
  //     response: ResponseModel<T>,
  //     resolve: (data: ResponseModel<T>) => void,
  //   ) => {
  //     try {
  //       if (!response) {
  //         throw new Error('Fetch API extension error');
  //       }

  //       switch (response?.status) {
  //         case HttpStatusCode.Unauthorized:
  //           eventEmitter.emit('LogoutEvent');
  //           break;

  //         case HttpStatusCode.InternalServerError:
  //           // Handle InternalServerError
  //           console.error('Internal Server Error', response.errors);
  //           eventEmitter.emit('ShowErrorToast', response.errors);

  //           break;

  //         case HttpStatusCode.ServiceUnavailable:
  //           // Handle ServiceUnavailable
  //           console.error('Service Unavailable', response.errors);
  //           eventEmitter.emit('ShowErrorToast', response.errors);

  //           break;
  //       }
  //       resolve(response);
  //     } catch (error) {
  //       onExtensionReload();
  //     }
  //   };

  //   function getFlowGuides(flowGuideId: number) {
  //     return new Promise<ResponseModel<FlowGuideModel>>((resolve) => {
  //       chrome?.runtime?.sendMessage(
  //         { from: ServiceWorkerMessage.GET_FLOWGUIDES, flowGuideId },
  //         function (response) {
  //           handleResponse(response.data, resolve);
  //         },
  //       );
  //     });
  //   }

  //   function getListNotesAndMasks(req: ListSearchReqModel) {
  //     return new Promise<ResponseModel<ListNoteModel>>((resolve) => {
  //       chrome?.runtime?.sendMessage(
  //         { from: ServiceWorkerMessage.GET_LIST_NOTES_AND_MASKS, req },
  //         function (response) {
  //           handleResponse(response.data, resolve);
  //         },
  //       );
  //     });
  //   }

  //   function getListNotes(req: ListSearchReqModel) {
  //     return new Promise<ResponseModel<ListNoteModel>>((resolve) => {
  //       chrome?.runtime?.sendMessage(
  //         { from: ServiceWorkerMessage.GET_LIST_NOTES, req },
  //         function (response) {
  //           handleResponse(response.data, resolve);
  //         },
  //       );
  //     });
  //   }

  //   function getListFlowGuideProperties() {
  //     return new Promise<ResponseModel<FlowGuidePropertiesModel[]>>(
  //       (resolve) => {
  //         chrome?.runtime?.sendMessage(
  //           { from: ServiceWorkerMessage.GET_LIST_FLOWGUIDE_PROPERTIES },
  //           function (response) {
  //             handleResponse(response.data, resolve);
  //           },
  //         );
  //       },
  //     );
  //   }

  //   function getIconData() {
  //     return new Promise<ResponseModel<IconDataModel>>((resolve) => {
  //       chrome?.runtime?.sendMessage(
  //         { from: ServiceWorkerMessage.GET_ICON_DATA },
  //         function (response) {
  //           handleResponse(response.data, resolve);
  //         },
  //       );
  //     });
  //   }

  //   function getCurrentAccountData() {
  //     return new Promise<ResponseModel<CurrentAccountDataModel>>((resolve) => {
  //       chrome?.runtime?.sendMessage(
  //         { from: ServiceWorkerMessage.GET_ACCOUNT_DATA },
  //         function (response) {
  //           handleResponse(response.data, resolve);
  //         },
  //       );
  //     });
  //   }

  //   function getServiceList(organizationId: number, fetch_all: boolean) {
  //     return new Promise<ResponseModel<ServiceListModel>>((resolve) => {
  //       chrome?.runtime?.sendMessage(
  //         {
  //           from: ServiceWorkerMessage.GET_SERVICE_LISTS,
  //           organizationId,
  //           fetch_all,
  //         },
  //         function (response) {
  //           handleResponse(response.data, resolve);
  //         },
  //       );
  //     });
  //   }

  //   function getServiceThemeDetails(serviceId: number) {
  //     return new Promise<ResponseModel<ServiceThemeDetailsModel>>((resolve) => {
  //       chrome?.runtime?.sendMessage(
  //         { from: ServiceWorkerMessage.GET_SERVICE_THEME_DETAILS, serviceId },
  //         function (response) {
  //           handleResponse(response.data, resolve);
  //         },
  //       );
  //     });
  //   }

  //   function authorizeAccount() {
  //     return new Promise<ResponseModel<AuthorizeResponseModel>>((resolve) => {
  //       chrome?.runtime?.sendMessage(
  //         { from: ServiceWorkerMessage.AUTHORIZE_ACCOUNT },
  //         function (response) {
  //           handleResponse(response.data, resolve);
  //         },
  //       );
  //     });
  //   }
  //   // Send message to capture the screenshot
  //   function captureScreenshot() {
  //     return new Promise<ResponseModel<string>>((resolve) => {
  //       chrome?.runtime?.sendMessage(
  //         { from: ServiceWorkerMessage.CAPTURE },
  //         function (response) {
  //           try {
  //             if (response) {
  //               resolve(response);
  //             } else {
  //               throw new Error('Screenshot failed');
  //             }
  //           } catch (error) {
  //             console.error('Error downloading screenshot:', error);
  //           }
  //         },
  //       );
  //     });
  //   }
  //   // Stream note for getting note content in a streaming way
  //   function streamNote(streamNote: StreamNoteModel, signal?: AbortSignal) {
  //     return new Promise<ResponseModel<string>>((resolve, reject) => {
  //       let aborted = false;

  //       // Listen to AbortController events
  //       if (signal) {
  //         signal.addEventListener('abort', () => {
  //           aborted = true;
  //           // Notify background script to cancel the stream
  //           chrome?.runtime?.sendMessage({
  //             from: ServiceWorkerMessage.STREAM_NOTE_CANCEL,
  //             noteId: streamNote.note_id,
  //           });
  //           // Reject the promise with a DOMException for consistency
  //           reject(new DOMException('Request aborted', 'AbortError'));
  //         });
  //       }

  //       // Send a message to the background script to start streaming
  //       chrome?.runtime?.sendMessage(
  //         { from: ServiceWorkerMessage.STREAM_NOTE, streamNote },
  //         function (response) {
  //           try {
  //             // If the request was aborted, do nothing
  //             if (aborted) return;

  //             console.log('Stream note request:', streamNote);
  //             console.log('Stream note response from website:', response);

  //             // Resolve the promise with the response data
  //             resolve(response);
  //           } catch (error) {
  //             console.error('Error handling stream note response:', error);
  //             reject(error);
  //           }
  //         },
  //       );
  //     });
  //   }

  //   // Stream note for getting flowguide content in streaming way
  //   function streamFlowguide(streamFlowguide: StreamFlowGuideModel) {
  //     return new Promise<ResponseModel<string>>((resolve) => {
  //       chrome?.runtime?.sendMessage(
  //         { from: ServiceWorkerMessage.STREAM_FLOWGUIDE, streamFlowguide },
  //         function (response) {
  //           try {
  //             console.log('Stream flowguide response:', streamFlowguide);
  //             console.log('Website response Stream flowguide:', response);
  //             resolve(response);
  //           } catch (error) {
  //             console.error('Error stream flowguide:', error);
  //           }
  //         },
  //       );
  //     });
  //   }

  //   // Sends a log operation to the Service Worker and returns a Promise
  //   function logOperation(logOperation: LogOperationModel): Promise<void> {
  //     if (mode === StateMode.SNIPPET) {
  //       return Promise.resolve();
  //     }
  //     return new Promise((resolve, reject) => {
  //       chrome?.runtime?.sendMessage(
  //         { from: ServiceWorkerMessage.LOG_OPERATION, logOperation },
  //         () => {
  //           try {
  //             resolve();
  //           } catch (error) {
  //             console.error('Error in log operation:', error);
  //             reject(error);
  //           }
  //         },
  //       );
  //     });
  //   }

  //   function getPlayedFlowguides() {
  //     return new Promise<ResponseModel<PlayedFlowguideModel[]>>((resolve) => {
  //       chrome?.runtime?.sendMessage(
  //         { from: ServiceWorkerMessage.GET_PLAYED_FLOWGUIDES },
  //         function (response) {
  //           handleResponse(response.data, resolve);
  //         },
  //       );
  //     });
  //   }

  //   function surveyUseSnippetApiFlag(
  //     options?: Readonly<{ useSnippetApi?: boolean }>,
  //   ): boolean {
  //     return options?.useSnippetApi === true;
  //   }

  //   function getSurveyDisplay(
  //     surveyId: number,
  //     options?: Readonly<{ useSnippetApi?: boolean }>,
  //   ) {
  //     return new Promise<ResponseModel<SurveyDisplayApiData>>((resolve) => {
  //       chrome?.runtime?.sendMessage(
  //         {
  //           from: ServiceWorkerMessage.GET_SURVEY_DISPLAY,
  //           surveyId,
  //           useSnippetApi: surveyUseSnippetApiFlag(options),
  //         },
  //         function (response) {
  //           handleResponse(response.data, resolve);
  //         },
  //       );
  //     });
  //   }

  //   function submitSurveyResponses(
  //     surveyId: number,
  //     body: SurveySubmitRequestBody,
  //     options?: Readonly<{ useSnippetApi?: boolean }>,
  //   ) {
  //     return new Promise<ResponseModel<SurveySubmitResponseData>>((resolve) => {
  //       chrome?.runtime?.sendMessage(
  //         {
  //           from: ServiceWorkerMessage.SUBMIT_SURVEY_RESPONSES,
  //           surveyId,
  //           body,
  //           useSnippetApi: surveyUseSnippetApiFlag(options),
  //         },
  //         function (response) {
  //           handleResponse(response.data, resolve);
  //         },
  //       );
  //     });
  //   }

  //   function resignUrl(url: string) {
  //     return new Promise<ResponseModel<string>>((resolve) => {
  //       chrome?.runtime?.sendMessage(
  //         { from: ServiceWorkerMessage.RESIGN_URL, url },
  //         function (response) {
  //           handleResponse(response.data, resolve);
  //         },
  //       );
  //     });
  //   }
  //   return {
  //     getFlowGuides,
  //     getListNotes,
  //     getListNotesAndMasks,
  //     getIconData,
  //     getCurrentAccountData,
  //     getServiceList,
  //     getServiceThemeDetails,
  //     authorizeAccount,
  //     getListFlowGuideProperties,
  //     streamNote,
  //     streamFlowguide,
  //     getPlayedFlowguides,
  //     captureScreenshot,
  //     logOperation,
  //     getSurveyDisplay,
  //     submitSurveyResponses,
  //     resignUrl,
  //   };
  // })();

  // /**
  //  * Send the authorization code to the extension
  //  * @param params
  //  * @returns
  //  */
  // function sendAuthorizationCodeToExtension(params: {
  //   state: string;
  //   accountId: number;
  //   authorizationCode: string;
  //   refreshToken: any;
  // }) {
  //   return new Promise((resolve) => {
  //     chrome?.runtime?.sendMessage(
  //       {
  //         type: 'SET_AUTHORIZATION_CODE',
  //         ...params,
  //       },
  //       (response) => {
  //         // Handle messaging errors
  //         if (chrome?.runtime?.lastError) {
  //           console.warn(
  //             '[OAuth Extension] SET_AUTHORIZATION_CODE failed:',
  //             chrome.runtime.lastError.message,
  //           );
  //           return resolve(false);
  //         }

  //         if (!response?.ok) {
  //           console.warn(
  //             '[OAuth Extension] SET_AUTHORIZATION_CODE response not ok',
  //           );
  //           return resolve(false);
  //         }

  //         resolve(true);
  //       },
  //     );
  //   });
  // }

  // /**
  //  * Open or focus the CMS tab
  //  * @param cmsBaseUrl - The URL of the CMS
  //  * @param state - The state of the authorization
  //  */
  // function openOrFocusCmsTab(cmsBaseUrl: string, state: string) {
  //   return new Promise((resolve) => {
  //     chrome?.runtime?.sendMessage(
  //       {
  //         type: 'OPEN_OR_FOCUS_CMS_TAB',
  //         cmsBaseUrl,
  //         state,
  //       },
  //       (response) => {
  //         if (response?.ok) {
  //           resolve(true);
  //         } else {
  //           resolve(false);
  //         }
  //       },
  //     );
  //   });
  // }

  return {
    // isServiceWorkerActive,
    // sendReturnData,
    // sendData,
    // updateData,
    // receiveData,
    // openSidePanel,
    // getSidePanelStatus,
    // getSidePanelWindowId,
    connect,
    sendMessageFrom,
    // closeSidePanel,
    // getActiveTabUrl,
    // getActiveTabInfo,
    // getWindowId,
    // fetchApi,
    // redirectOnNewTab,
    // sendAuthorizationCodeToExtension,
    // openOrFocusCmsTab,
  };
})();
