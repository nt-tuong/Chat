import { RESPONSE_STATUS } from "../core/constants";
import type { RuntimeMessageResponse } from "../core/type";

export function createOkResponse<T>(data: T): RuntimeMessageResponse<T> {
    return { status: RESPONSE_STATUS.OK, data, isReady: true };
}

export function createErrorResponse(): RuntimeMessageResponse<null> {
    return { status: RESPONSE_STATUS.ERROR, data: null, isReady: false };
}

export function getSenderWindowId(sender: chrome.runtime.MessageSender): number | undefined {
    return sender.tab?.windowId;
}

export function runAsyncHandler(
    task: () => Promise<unknown>,
    sendResponse: (response?: RuntimeMessageResponse<unknown>) => void,
): boolean {
    void task()
        .then((data) => sendResponse(createOkResponse(data ?? null)))
        .catch((error) => {
            console.error(error);
            sendResponse(createErrorResponse());
        });
    return true;
}
