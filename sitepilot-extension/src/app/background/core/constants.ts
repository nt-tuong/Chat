import type { PartialGlobalState } from './type';

/** Site enum — clients that connect to the service worker */
export enum Site {
  MAIN = 'MAIN',
  SIDE_PANEL = 'SIDE_PANEL',
  CMS = 'CMS',
  EXTERNAL = 'EXTERNAL',
}

/** Service worker one-shot message keys (chrome.runtime.sendMessage) */
export enum ServiceWorkerMessage {
  OPEN_SIDE_PANEL = 'openSidePanel',
  CLOSE_SIDE_PANEL = 'closeSidePanel',
  CLOSE_SIDE_PANEL_PLAY_GUIDE = 'closeSidePanelWhenPlayGuide',
  GET_WINDOW_ID = 'getWindowId',
  GET_SIDE_PANEL_TAB_ID = 'getSidePanelTabId',
}

/** Matches QuickFormStatusEnum.NONE in src/models */
export enum QuickFormStatusEnum {
  NONE = 0,
}

export const MESSAGE_DEBOUNCE_MS = 100;
/** Quiet period before delivering coalesced tab metadata updates (title/url/status). */
export const TAB_UPDATE_COALESCE_MS = 200;
export const PORT_NAME_WINDOW_ID_PATTERN = /\d+/;
export const KEEP_ALIVE_INTERVAL_MS = 20_000;
export const SESSION_STORAGE_ACCESS_LEVEL =
  'TRUSTED_AND_UNTRUSTED_CONTEXTS' as const;

export const SIDE_PANEL_PATH = 'sidePanel/index.html';
export const SIDE_PANEL_LOADING_PATH = 'sidePanel/index-loading.html';
export const CMS_QUERY_PARAM = 'openFromCMS=true';

export const CONTEXT_MENU_ID = 'Gunouta' as const;
export const CONTEXT_MENU_TITLE = 'Gunouta' as const;

export const RESPONSE_STATUS = {
  OK: 'OK',
  ERROR: 'ERROR',
} as const;

/** Same key as models/enum StorageKey.IS_OPEN_SIDE_PANEL — kept local for isolation */
export const STORAGE_KEY_IS_OPEN_SIDE_PANEL = 'isOpenSidePanel' as const;

const baseResetState: PartialGlobalState = {
  isOpenSidePanel: false,
  toastMessages: [],
  toastFavoriteMessages: [],
  elementSelect: null,
  isLoading: { loading: false },
  quickFormStatus: QuickFormStatusEnum.NONE,
  quickFormData: null,
  currentEditDictItem: null,
  newQuickFormItems: { items: [], page_url: undefined },
  elementValuePickerModal: { isOpen: false, requestId: 0 },
  elementValuePickerResult: null,
  elementSent: null,
  quickFormPreview: null,
};

export const resetStateWhenClose: PartialGlobalState = {
  ...baseResetState,
  memoTooltip: { isViewInList: true, moveFromMain: false },
};

export const resetState: PartialGlobalState = { ...baseResetState };
