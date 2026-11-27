import { STORAGE_KEY_IS_OPEN_SIDE_PANEL } from '../core/constants';
import type { WindowIsOpenSidePanel } from '../core/type';
import {
  getSessionStorageValue,
  setSessionStorageValue,
} from './chromeSessionStorage';

/**
 * Sets the side panel open status for a window in chrome.storage.session.
 * Clone of utils/windowCommonFunctions.
 */
export async function setWindowIsOpenSidePanel(
  windowId: number,
  isOpenSidePanel: boolean,
): Promise<void> {
  try {
    const windowIsOpenSidePanelData =
      (await getSessionStorageValue<WindowIsOpenSidePanel[]>(
        STORAGE_KEY_IS_OPEN_SIDE_PANEL,
      )) || [];

    const existingWindowIndex = windowIsOpenSidePanelData.findIndex(
      (data) => data.windowId === windowId,
    );

    let updatedData: WindowIsOpenSidePanel[];
    if (existingWindowIndex === -1) {
      updatedData = [
        ...windowIsOpenSidePanelData,
        { windowId, isOpenSidePanel },
      ];
    } else {
      updatedData = windowIsOpenSidePanelData.map((data, index) =>
        index === existingWindowIndex ? { ...data, isOpenSidePanel } : data,
      );
    }

    await setSessionStorageValue(STORAGE_KEY_IS_OPEN_SIDE_PANEL, updatedData);
  } catch (error) {
    console.error('Error setting window is open side panel:', error);
  }
}
