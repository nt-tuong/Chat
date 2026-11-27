import type { Site } from './constants';

export interface TabInfo {
  url?: string;
  name?: string;
}

export type AdditionMessage = {
  mainCurrentTabInfo?: TabInfo | null;
  currentTabInfo?: TabInfo | null;
  shouldOpenSidePanel?: boolean;
  assetType?: number;
  assetId?: number;
};

export type PartialGlobalState = {
  isOpenSidePanel?: boolean;
  toastMessages?: unknown[];
  toastFavoriteMessages?: unknown[];
  elementSelect?: unknown;
  isLoading?: { loading: boolean; isLoadingFromMain?: boolean };
  memoTooltip?: { isViewInList?: boolean; moveFromMain?: boolean };
  quickFormStatus?: number;
  quickFormData?: unknown;
  currentEditDictItem?: unknown;
  newQuickFormItems?: { items: unknown[]; page_url?: string };
  elementValuePickerModal?: { isOpen: boolean; requestId: number };
  elementValuePickerResult?: unknown;
  elementSent?: unknown;
  quickFormPreview?: unknown;
  isSignIn?: boolean;
  [key: string]: unknown;
};

export type MessageData = PartialGlobalState & AdditionMessage;

export interface ISiteMessage {
  site: Site;
  portName: string;
  windowId: number;
  data: MessageData;
  isSync?: boolean;
  fromSite?: Site;
}

export interface OpenSidePanelOptions {
  isOpenFromCMS?: boolean;
  hasLoading?: boolean;
}

export type ResponseStatus = 'OK' | 'ERROR';

export interface RuntimeMessageResponse<T = unknown> {
  status: ResponseStatus;
  data: T;
  isReady: boolean;
}

export interface RuntimeMessagePayload {
  from?: string;
  isOpenFromCMS?: boolean;
  hasLoading?: boolean;
}

export interface ExternalMessageRequest {
  data?: MessageData;
}

export interface WindowIsOpenSidePanel {
  windowId: number;
  isOpenSidePanel: boolean;
}
