const SELECTED_OVERLAY_ID = "gunouta-overlay";

// utils
import { instanceShadowRoot } from '@/utils/HTML/ShadowRootManager';

// Styles
import styles from '@/styles/entries/main/index.module.css';
import { GHtmlHelper } from '@/utils/HTML';

const useOverlay = () => {
    let overlayElement: SVGSVGElement | null = null;

    /**
     * Create or update an overlay for the hovered element
     * @param elHover - The element that is being hovered
     */
    function drawOverlay(elHover: HTMLElement) {
        if (!overlayElement) {
            overlayElement = document.createElementNS("http://www.w3.org/2000/svg", "svg");
            overlayElement.classList.add(`${styles.gunoutaOverlayContainer}`);
            overlayElement.id = SELECTED_OVERLAY_ID;

            const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
            path.classList.add(`${styles.gunoutaOverlayHover}`);
            overlayElement.appendChild(path);

            const mainAppElement = instanceShadowRoot.getDivApp();
            mainAppElement?.appendChild(overlayElement);
        }

        const path = overlayElement.querySelector("path");

        if (path) {
            GHtmlHelper.applyOverlayPath(
                path,
                GHtmlHelper.computeOverlayOpeningProperties(elHover)
            );
        }
    }

    function clearOverlay() {
        if (overlayElement) {
            overlayElement.remove();
            overlayElement = null;
            return;
        }

        instanceShadowRoot.getMainAppElement()?.querySelector(`#${SELECTED_OVERLAY_ID}`)?.remove();
    }

    return {
        drawOverlay,
        clearOverlay
    };
};

export default useOverlay;