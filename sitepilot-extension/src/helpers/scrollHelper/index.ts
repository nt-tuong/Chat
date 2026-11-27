// import { ElementDetailModel, ElementModel } from "models/elementModel";
// import { TableOptionValue } from "models/enum/commonEnum";
// import {
//     buttonSelector,
//     cellSelector,
//     checkBoxAndRadioSelector,
//     EXTENSION_ELEMENT_ID,
//     inputSelector,
//     SCROLL_DEBUG_HOST_ID,
//     selectSelector,
//     SNIPPET_ELEMENT_ID
// } from "utils/constants";

/* ==========================================================================
 * ScrollHelper
 *
 * Luồng xử lý của scrollToElement:
 *
 *   Bước 1. Đưa element vào khung nhìn (viewport)
 *           - Tính vùng nhìn thấy thực sự = viewport ∩ tất cả ancestor có overflow
 *             (đi xuyên qua cả iframe lồng nhau, mọi phép đo quy về toạ độ của frame cao nhất).
 *           - Nếu element chưa nằm trọn trong vùng đó -> scrollIntoView (1 lệnh duy nhất,
 *             trình duyệt tự cuộn mọi ancestor, không cần phân biệt có scroll parent hay không).
																					  
 *           - Nếu trình duyệt không cuộn hết (ví dụ không cuộn qua iframe) -> cuộn tay bù một lần.
 *           - scrollIntoView cũng cuộn cả ancestor overflow: hidden (người dùng không thể tự cuộn).
 *             Các vị trí đó được chụp trước và KHÔI PHỤC ngay sau đó (chỉ trục bị ẩn), nếu không
 *             nội dung bị che sẽ trượt vào vùng nhìn thấy (ví dụ thanh cuộn của DataTables FixedColumns).
 *
 *   Bước 2. Phát hiện bị che (sticky header / cột cố định / overlay...) rồi scroll bù theo kiểu "dò và đo"
 *           - Hit-test thật sự tại nhiều điểm trong phần nhìn thấy của anchor, ở từng document trong chuỗi iframe.
 *           - Nếu bị che: với mỗi trong 4 hướng, scroll INSTANT từng bước nhỏ dọc chuỗi scroller và đo lại
 *             cho đến khi hết bị che. Không suy đoán blocker bám cạnh nào hay hình dạng ra sao
 *             (ô sticky trong bảng chỉ là một ô nhỏ, hình dạng của nó không nói lên nó bám cạnh nào).
 *             Dò trong cùng một tác vụ nên không có frame nào được vẽ ở giữa, xong khôi phục vị trí ban đầu.
 *           - Chọn hướng cần dịch ít nhất (cộng thêm một chút lề) rồi chạy MỘT animation tới đúng vị trí đó.
 *           - Lặp tối đa MAX_OCCLUSION_RETRY lần để kiểm chứng.
 *
 * Iframe: hỗ trợ iframe CÙNG origin (truy cập được frameElement).
 * Iframe khác origin: frame cha không truy cập được nên frame hiện tại được coi là frame cao nhất,
 * chỉ xử lý được phần nằm trong frame đó.
 *
 * Giới hạn đã biết:
 *  - Phép đổi toạ độ chỉ hỗ trợ translate + scale của iframe (không hỗ trợ rotate / skew),
 *    và chưa tính CSS transform của các ancestor nằm ngoài iframe.
 *  - Dò-và-đo chỉ thử 4 hướng, tối đa PROBE_MAX_PX mỗi hướng. Blocker đi theo element (không đứng yên khi scroll)
 *    thì không hướng nào giúp được và code bỏ qua.
 *  - Mỗi lần dò làm phát sinh thêm một sự kiện scroll (do khôi phục vị trí), và không dùng được với
 *    danh sách ảo hoá (virtual scroll) vì DOM không cập nhật đồng bộ theo scroll.
 *  - Việc dừng smooth scroll đang chạy (khi có lần gọi mới) có thể khác nhau giữa các trình duyệt.
 * ========================================================================== */

/* ------------------------------ Types ------------------------------ */

/** Hình chữ nhật theo toạ độ viewport (giống DOMRect nhưng gọn hơn). */
type Box = {
    left: number;
    top: number;
    right: number;
    bottom: number;
};

/**
 * Phép biến đổi toạ độ từ viewport của một window sang viewport của frame cao nhất truy cập được:
 *   top = offset + local * scale
 * (scale khác 1 khi iframe bị CSS transform: scale()).
 */
type FrameTransform = {
    ox: number;
    oy: number;
    sx: number;
    sy: number;
};

/** Kế hoạch scroll ở bước 1. */
type IntoViewPlan = {
    needed: boolean;
    block: ScrollLogicalPosition;
    inline: ScrollLogicalPosition;
};

type ProbeResult = "clear" | "blocked" | "out";

/** Ảnh chụp vị trí scroll của cả chuỗi scroller, dùng để khôi phục hoặc cuộn tới sau khi dò. */
type ScrollSnapshot = Array<{ scroller: HTMLElement; x: number; y: number }>;

/**
 * Ảnh chụp các ancestor mà người dùng KHÔNG thể tự cuộn ở một trục (overflow: hidden / clip).
 * lockX / lockY = trục đó bị khoá, phải giữ nguyên vị trí.
 */
type LockedSnapshot = Array<{ el: HTMLElement; x: number; y: number; lockX: boolean; lockY: boolean }>;

interface GetIndependentBlockersOptions {
    includeDescendants?: boolean; // Bao gồm blocker là con cháu của target.
    includeAncestors?: boolean; // Bao gồm blocker là tổ tiên của target.
}

export enum ScrollTargetModeEnum {
    SELF = "self",
    CELL = "cell",
    AUTO = "auto",
}

export interface IScrollToElementOptions {
    /** SELF = scroll chính element; CELL = td/th gần nhất; AUTO = tìm cell theo cách cũ (legacy) */
    scrollTarget?: ScrollTargetModeEnum;
}

/* ----------------------------- Constants ----------------------------- */

const AUTO_SCROLL_STYLE = ["auto", "scroll", "overlay"];
const TABLE_CELL_TAGS = new Set(["td", "th"]);

/** Bật để log + vẽ khung debug. Mặc định tắt để không có vòng rAF và console.log trong luồng chính. */
const SCROLL_DEBUG = false;

/** Tốc độ cuộn (px/ms). 2 = 2000px/giây. */
const SCROLL_SPEED_PX_PER_MS = 2;
/** Thời lượng tối thiểu / tối đa của một lần cuộn (ms). */
const SCROLL_MIN_DURATION = 180;
const SCROLL_MAX_DURATION = 600;
/** 0 = tốc độ đều hoàn toàn (linear), 1 = easeInOutCubic. Giá trị nhỏ thì đều hơn, đầu/cuối vẫn mượt. */
const SCROLL_EASE_BLEND = 0.35;
/** Dung sai (px) khi so sánh "nằm trọn trong vùng nhìn thấy" (tránh lỗi sub-pixel). */
const VISIBLE_TOLERANCE = 1;
/** Số lần tối đa phát hiện bị che -> scroll bù. */
const MAX_OCCLUSION_RETRY = 10;
/** Nếu độ lệch cần bù nhỏ hơn mức này (px) thì bỏ qua. */
const MIN_ADJUST_PX = 1;
/** Nếu scroller đã ở đúng vị trí (sai lệch nhỏ hơn mức này) thì không ghi lại scroll. */
const SCROLL_EPSILON = 0.5;
/** Khoảng dò tối đa (px) theo mỗi hướng. Hết khoảng này mà vẫn bị che thì bỏ hướng đó. */
const PROBE_MAX_PX = 1000;
/** Chia khoảng dò tối đa thành bấy nhiêu bước thô (1000 / 16 = 62.5px mỗi bước). */
const PROBE_COARSE_STEPS = 16;
/** Độ chính xác cuối cùng sau khi chia đôi (px). */
const PROBE_PRECISION_PX = 2;
/** Lề thêm (px) sau khi hết bị che, để element không dừng sát mép blocker. */
const PROBE_MARGIN_PX = 16;
/** 4 hướng dò: [ux, uy] với (1, 0) = scroll sang phải, (0, 1) = scroll xuống. */
const PROBE_DIRECTIONS: ReadonlyArray<readonly [number, number]> = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/** Điểm lấy mẫu trong phần nhìn thấy của element, theo tỉ lệ (ngang, dọc): tâm + 4 điểm lệch về bốn phía. */
const OCCLUSION_SAMPLES: ReadonlyArray<readonly [number, number]> = [[0.5, 0.5], [0.15, 0.5], [0.85, 0.5], [0.5, 0.15], [0.5, 0.85]];

/**
 * Token của lần gọi scrollToElement gần nhất.
 * Lần gọi mới sẽ làm lần gọi cũ tự dừng ở các điểm kiểm tra sau mỗi `await`.
 */
let currentRunId = 0;

/**
 * Chuỗi scroller của lần gọi scrollToElement gần nhất.
 * Lần gọi mới dùng nó để dừng các smooth scroll còn đang chạy của lần gọi trước.
 */
let lastScrollChain: HTMLElement[] = [];

/* ------------------------ DOM order helpers ------------------------ */

/**
 * Kiểm tra element a có đứng TRƯỚC element b trong thứ tự tài liệu hay không.
 */
function isBefore(a: HTMLElement, b: HTMLElement): boolean {
    return !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
}

/**
 * Kiểm tra element a có đứng SAU element b trong thứ tự tài liệu hay không.
 */
function isAfter(a: HTMLElement, b: HTMLElement): boolean {
    return !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_PRECEDING);
}

/* ------------------------- Target resolution ------------------------- */

function isTableCell(element: HTMLElement): boolean {
    return TABLE_CELL_TAGS.has(element.tagName.toLowerCase());
}

/**
 * Xác định element nào được dùng làm "đối tượng cuộn" (target).
 *  - SELF : chính element.
 *  - CELL : td/th gần nhất (không có thì dùng chính element).
 *  - AUTO : giống CELL (nếu element nằm trong cell thì dùng cell, không thì dùng chính nó).
 *
 * Lưu ý: nhánh fallback cũ của AUTO (scrollIntoView inline "end" mà không xử lý bị che)
 * đã bỏ, giờ element không nằm trong table cũng đi qua cùng một luồng như SELF.
 */
function resolveScrollTarget(
    htmlEle: HTMLElement,
    scrollTarget: ScrollTargetModeEnum = ScrollTargetModeEnum.AUTO
): HTMLElement {
    if (scrollTarget === ScrollTargetModeEnum.SELF) {
        return htmlEle;
    }

    if (isTableCell(htmlEle)) {
        return htmlEle;
    }

    const cell = htmlEle.closest("td, th") as HTMLElement | null;
    return cell ?? htmlEle;
}

/* ------------------------------ Iframe ------------------------------ */

/**
 * Lấy thẻ iframe chứa window này.
 * Trả về null nếu window là frame cao nhất, hoặc frame cha khác origin (không truy cập được).
 */
function getFrameElement(win: Window | null | undefined): HTMLElement | null {
    try {
        return (win?.frameElement as HTMLElement | null) ?? null;
    } catch {
        // Một số trình duyệt ném lỗi bảo mật khi truy cập frame khác origin
        return null;
    }
}

/**
 * Phép biến đổi toạ độ từ BÊN TRONG iframe sang toạ độ của document chứa thẻ iframe đó.
 * Tính cả border, padding và scale (CSS transform) của thẻ iframe.
 */
function getFrameStep(frameEl: HTMLElement): FrameTransform {
    const parentWin = frameEl.ownerDocument.defaultView;
    const rect = frameEl.getBoundingClientRect();
    const style = parentWin?.getComputedStyle(frameEl);

    // rect.width là kích thước sau transform, offsetWidth là kích thước trước transform
    const sx = frameEl.offsetWidth ? rect.width / frameEl.offsetWidth : 1;
    const sy = frameEl.offsetHeight ? rect.height / frameEl.offsetHeight : 1;

    const paddingLeft = parseFloat(style?.paddingLeft ?? "0") || 0;
    const paddingTop = parseFloat(style?.paddingTop ?? "0") || 0;

    return {
        ox: rect.left + (frameEl.clientLeft + paddingLeft) * sx,
        oy: rect.top + (frameEl.clientTop + paddingTop) * sy,
        sx,
        sy,
    };
}

/**
 * Phép biến đổi toạ độ từ viewport của `win` lên viewport của frame cao nhất truy cập được.
 * Đi ngược chuỗi frameElement và gộp từng bước lại.
 */
function getFrameTransform(win: Window | null | undefined): FrameTransform {
    let transform: FrameTransform = { ox: 0, oy: 0, sx: 1, sy: 1 };
    let current = win;

    while (current) {
        const frameEl = getFrameElement(current);
        if (!frameEl) break;

        // Gộp: điểm p -> (toạ độ trong document cha) = step(transform(p))
        const step = getFrameStep(frameEl);
        transform = {
            ox: step.ox + transform.ox * step.sx,
            oy: step.oy + transform.oy * step.sy,
            sx: transform.sx * step.sx,
            sy: transform.sy * step.sy,
        };

        current = frameEl.ownerDocument.defaultView;
    }

    return transform;
}

/** Áp phép biến đổi toạ độ lên một Box. */
function applyTransform(box: Box, t: FrameTransform): Box {
    return {
        left: t.ox + box.left * t.sx,
        top: t.oy + box.top * t.sy,
        right: t.ox + box.right * t.sx,
        bottom: t.oy + box.bottom * t.sy,
    };
}

/* ------------------------- Scroll container ------------------------- */

/** Có phải scroller gốc của tài liệu (html / body / scrollingElement) không. */
function isRootScroller(el: HTMLElement): boolean {
    const doc = el.ownerDocument;
    return el === doc.scrollingElement
        || el === doc.documentElement
        || el === doc.body;
}

/** Người dùng có thể tự cuộn trục này không (overflow auto / scroll / overlay). */
function canUserScrollAxis(style: CSSStyleDeclaration, axis: "x" | "y"): boolean {
    const v = axis === "x" ? style.overflowX : style.overflowY;
    return AUTO_SCROLL_STYLE.includes(v);
}

/** Trục này bị cắt nhưng người dùng không tự cuộn được (hidden / clip). */
function isAxisLocked(style: CSSStyleDeclaration, axis: "x" | "y"): boolean {
    const v = axis === "x" ? style.overflowX : style.overflowY;
    return v === "hidden" || v === "clip";
}

/**
 * Lấy ancestor có thể scroll gần nhất của element (trong cùng document).
 * Nếu không có thì trả về scroller gốc của document.
 */
function getScrollableParent(element: HTMLElement): HTMLElement {
    const doc = element.ownerDocument;
    const view = doc.defaultView ?? window;
    let parent = element.parentElement;

    while (parent) {
        const style = view.getComputedStyle(parent);

        // Kiểm tra từng trục riêng: overflow cho phép cuộn VÀ nội dung thật sự tràn theo đúng trục đó
        // (tránh chọn nhầm parent có overflow-x: hidden nhưng nội dung chỉ tràn ngang)
        const canScrollY = canUserScrollAxis(style, "y") && parent.scrollHeight > parent.clientHeight;
        const canScrollX = canUserScrollAxis(style, "x") && parent.scrollWidth > parent.clientWidth;

        if (canScrollX || canScrollY) {
            return parent;
        }

        parent = parent.parentElement;
    }

    // Không có scroll parent -> dùng scroller gốc
    return (doc.scrollingElement as HTMLElement) ?? doc.documentElement;
}

/**
 * Dừng scroll đang chạy của scroll parent (của `element`) tại vị trí hiện tại.
 * Dùng behavior "instant" để lệnh dừng không bị CSS `scroll-behavior: smooth` làm chậm lại.
 */
function stopScrollParent(element: HTMLElement | null): void {
    if (!element) return;

    const parent = getScrollableParent(element);
    parent.scrollTo({ top: parent.scrollTop, left: parent.scrollLeft, behavior: "instant" as ScrollBehavior });
}

/**
 * Chuỗi scroller của element, từ trong ra ngoài, đi xuyên qua iframe:
 * scroll parent gần nhất -> ... -> scroller gốc của document -> (thẻ iframe) -> scroll parent của iframe -> ...
 */
function getScrollerChain(el: HTMLElement): HTMLElement[] {
    const chain: HTMLElement[] = [];
    let current: HTMLElement | null = el;

    while (current) {
        // Các scroller lồng nhau trong cùng một document
        let scroller = getScrollableParent(current);
        while (!isRootScroller(scroller)) {
            chain.push(scroller);
            scroller = getScrollableParent(scroller);
        }
        chain.push(scroller); // scroller gốc của document

        // Có iframe chứa document này -> tiếp tục từ thẻ iframe trong document cha
        current = getFrameElement(current.ownerDocument.defaultView);
    }

    return chain;
}

/**
 * Element dùng để đọc kích thước/vị trí scroll.
 * Scroller gốc phải đọc qua scrollingElement mới đúng.
 */
function getScrollMetricsElement(scroller: HTMLElement): HTMLElement {
    if (isRootScroller(scroller)) {
        const doc = scroller.ownerDocument;
        return (doc.scrollingElement as HTMLElement) ?? doc.documentElement;
    }
    return scroller;
}

/** Vị trí scroll hiện tại của scroller. */
function getScrollPosition(scroller: HTMLElement): { x: number; y: number } {
    const metrics = getScrollMetricsElement(scroller);
    return { x: metrics.scrollLeft, y: metrics.scrollTop };
}

/** Cuộn scroller đi (dx, dy), mặc định kiểu smooth (đơn vị px của chính scroller đó). */
function scrollScrollerBy(scroller: HTMLElement, dx: number, dy: number, behavior: ScrollBehavior = "smooth"): void {
    if (isRootScroller(scroller)) {
        (scroller.ownerDocument.defaultView ?? window).scrollBy({ left: dx, top: dy, behavior });
        return;
    }
    scroller.scrollBy({ left: dx, top: dy, behavior });
}

/**
 * Cuộn scroller tới vị trí tuyệt đối (x, y), mặc định ngay lập tức, không animation.
 * Bỏ qua nếu scroller đã ở đúng vị trí (tránh sự kiện scroll thừa và scrollbar overlay nháy lên),
 * trừ khi force = true (dùng để "đóng băng" một smooth scroll đang chạy).
 */
function scrollScrollerTo(
    scroller: HTMLElement,
    x: number,
    y: number,
    behavior: ScrollBehavior = "instant" as ScrollBehavior,
    force = false,
): void {
    if (!force) {
        const current = getScrollPosition(scroller);
        if (Math.abs(current.x - x) < SCROLL_EPSILON && Math.abs(current.y - y) < SCROLL_EPSILON) return;
    }

    // behavior "instant" để lệnh không bị CSS `scroll-behavior: smooth` làm chậm lại
    const options = { left: x, top: y, behavior };

    if (isRootScroller(scroller)) {
        (scroller.ownerDocument.defaultView ?? window).scrollTo(options);
        return;
    }
    scroller.scrollTo(options);
}

/**
 * Dừng các smooth scroll đang chạy trên cả chuỗi scroller bằng cách "đóng băng" tại vị trí hiện tại.
 * (stopScrollParent chỉ dừng được scroll parent gần nhất, không đủ khi có nhiều tầng / iframe.)
 *
 * Lưu ý: cách dừng smooth scroll bằng lệnh scroll instant có thể khác nhau giữa các trình duyệt.
 */
function stopScrollChain(chain: HTMLElement[]): void {
    for (const scroller of chain) {
        const position = getScrollPosition(scroller);
        scrollScrollerTo(scroller, position.x, position.y, "instant" as ScrollBehavior, true);
    }
}

function clamp(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), max);
}

/**
 * Phân phối độ lệch (dx, dy) dọc chuỗi scroller.
 * Mỗi scroller (từ trong ra ngoài) cuộn tối đa lượng nó còn cuộn được,
 * phần dư chuyển cho scroller kế tiếp.
 * Trục nào của scroller bị overflow: hidden / clip thì không cuộn (giữ nguyên).
 *
 * dx/dy tính theo toạ độ của frame cao nhất; mỗi scroller được quy đổi
 * về px của chính nó (chia cho scale của iframe chứa nó).
 *
 * behavior "smooth" để cuộn thật, "instant" để dò thử (xem findClearScrollPositions).
 *
 * @returns true nếu có ít nhất một scroller đã được phát lệnh cuộn
 */
function scrollChainBy(chain: HTMLElement[], dx: number, dy: number, behavior: ScrollBehavior = "smooth"): boolean {
    let remainX = dx;
    let remainY = dy;
    let moved = false;

    for (const scroller of chain) {
        if (Math.abs(remainX) < MIN_ADJUST_PX && Math.abs(remainY) < MIN_ADJUST_PX) break;

        const metrics = getScrollMetricsElement(scroller);
        const transform = getFrameTransform(scroller.ownerDocument.defaultView);
        const scaleX = transform.sx || 1;
        const scaleY = transform.sy || 1;

        const position = getScrollPosition(scroller);
        const maxX = Math.max(0, metrics.scrollWidth - metrics.clientWidth);
        const maxY = Math.max(0, metrics.scrollHeight - metrics.clientHeight);

        // Trang RTL: scrollLeft chạy từ -max đến 0 (không phải 0 đến max) ở các trình duyệt hiện đại
        const view = metrics.ownerDocument.defaultView ?? window;
        const style = view.getComputedStyle(metrics);
        const isRtl = style.direction === "rtl";
        const minLeft = isRtl ? -maxX : 0;
        const maxLeft = isRtl ? 0 : maxX;

        // Scroller gốc luôn cuộn được; scroller thường chỉ cuộn trục mà overflow cho phép
        const isRoot = isRootScroller(scroller);
        const allowX = isRoot || canUserScrollAxis(style, "x");
        const allowY = isRoot || canUserScrollAxis(style, "y");

        // Lượng cuộn (px của scroller) trong giới hạn còn cuộn được
        const moveX = allowX ? clamp(remainX / scaleX, minLeft - position.x, maxLeft - position.x) : 0;
        const moveY = allowY ? clamp(remainY / scaleY, -position.y, maxY - position.y) : 0;

        if (Math.abs(moveX) < MIN_ADJUST_PX && Math.abs(moveY) < MIN_ADJUST_PX) continue;

        scrollScrollerBy(scroller, moveX, moveY, behavior);
        moved = true;

        // Phần còn lại (quy về toạ độ frame cao nhất) cho scroller tiếp theo
        remainX -= moveX * scaleX;
        remainY -= moveY * scaleY;
    }

    return moved;
}

/* ------------------- Locked (overflow: hidden) scrollers ------------------- */

/**
 * Mọi ancestor (xuyên iframe) có ít nhất một trục bị overflow: hidden / clip.
 * scrollIntoView của trình duyệt vẫn cuộn được các element này bằng JS dù người dùng không cuộn được,
 * nên ta cần biết chúng để khôi phục vị trí.
 */
function getLockedAncestors(el: HTMLElement): HTMLElement[] {
    const result = new Set<HTMLElement>();
    let current: HTMLElement | null = el;

    while (current) {
        const doc = current.ownerDocument;
        const view = doc.defaultView ?? window;
        let node: HTMLElement | null = current.parentElement;

        while (node) {
            if (!isRootScroller(node)) {
                const style = view.getComputedStyle(node);
                if (isAxisLocked(style, "x") || isAxisLocked(style, "y")) {
                    result.add(node);
                }
            }
            node = node.parentElement;
        }

        current = getFrameElement(view);
    }

    return [...result];
}

function takeLockedSnapshot(elements: HTMLElement[]): LockedSnapshot {
    return elements.map((el) => {
        const view = el.ownerDocument.defaultView ?? window;
        const style = view.getComputedStyle(el);
        return {
            el,
            x: el.scrollLeft,
            y: el.scrollTop,
            lockX: isAxisLocked(style, "x"),
            lockY: isAxisLocked(style, "y"),
        };
    });
}

/**
 * Trả các ancestor overflow: hidden về vị trí cũ (chỉ trục bị khoá, trục người dùng tự cuộn được thì giữ nguyên).
 * Nhờ vậy nội dung đang bị cắt (ví dụ thanh cuộn của DataTables FixedColumns) không trượt vào vùng nhìn thấy.
 */
function restoreLockedSnapshot(snapshot: LockedSnapshot): void {
    for (const { el, x, y, lockX, lockY } of snapshot) {
        const nextX = lockX ? x : el.scrollLeft;
        const nextY = lockY ? y : el.scrollTop;

        if (Math.abs(el.scrollLeft - nextX) < SCROLL_EPSILON && Math.abs(el.scrollTop - nextY) < SCROLL_EPSILON) continue;

        el.scrollTo({ left: nextX, top: nextY, behavior: "instant" as ScrollBehavior });
    }
}

/* --------------------------- Box utilities --------------------------- */

/**
 * Vùng nội dung nhìn thấy của một scroller (toạ độ viewport của window chứa nó).
 * Dùng clientLeft/clientTop/clientWidth/clientHeight nên tự động loại trừ border và scrollbar,
 * không cần tính tay kích thước scrollbar.
 */
function getClientBox(scroller: HTMLElement): Box {
    if (isRootScroller(scroller)) {
        // Phải đọc qua scrollingElement: ở quirks mode (trang không có DOCTYPE), documentElement.clientHeight
        // trả về chiều cao của CẢ tài liệu chứ không phải viewport, còn scrollingElement (body) mới đúng.
        const viewportEl = getScrollMetricsElement(scroller);
        return {
            left: 0,
            top: 0,
            right: viewportEl.clientWidth,
            bottom: viewportEl.clientHeight,
        };
    }

    const rect = scroller.getBoundingClientRect();
    const left = rect.left + scroller.clientLeft;
    const top = rect.top + scroller.clientTop;

    return {
        left,
        top,
        right: left + scroller.clientWidth,
        bottom: top + scroller.clientHeight,
    };
}

/** Giao của hai Box (có thể ra Box rỗng/âm nếu không giao nhau). */
function intersectBox(a: Box, b: Box): Box {
    return {
        left: Math.max(a.left, b.left),
        top: Math.max(a.top, b.top),
        right: Math.min(a.right, b.right),
        bottom: Math.min(a.bottom, b.bottom),
    };
}

/** Chuyển DOMRect sang Box. */
function toBox(rect: DOMRect): Box {
    return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
}

/** Box rỗng hoặc ngược (không còn diện tích nhìn thấy). */
function isEmptyBox(box: Box): boolean {
    return box.right <= box.left || box.bottom <= box.top;
}

/** Rect của element theo toạ độ của frame cao nhất truy cập được. */
function getRectInTop(el: HTMLElement): Box {
    return applyTransform(toBox(el.getBoundingClientRect()), getFrameTransform(el.ownerDocument.defaultView));
}

/* --------------------- Step 1: bring into viewport --------------------- */

/**
 * Tính vùng nhìn thấy thực sự của element (toạ độ frame cao nhất):
 * viewport giao với vùng nội dung của MỌI ancestor có overflow khác "visible",
 * đi xuyên qua mọi iframe chứa element.
 * (Hỗ trợ nhiều tầng scroll lồng nhau.)
 */
function getVisibleClipBox(el: HTMLElement): Box {
    const clip: Box = { left: -Infinity, top: -Infinity, right: Infinity, bottom: Infinity };
    let current: HTMLElement | null = el;

    while (current) {
        const doc = current.ownerDocument;
        const view = doc.defaultView ?? window;
        const transform = getFrameTransform(view);

        // Ancestor trong cùng document
        let parent = current.parentElement;
        while (parent && parent !== doc.documentElement) {
            const style = view.getComputedStyle(parent);
            const clipsX = style.overflowX !== "visible";
            const clipsY = style.overflowY !== "visible";

            if (clipsX || clipsY) {
                const box = applyTransform(getClientBox(parent), transform);

                // Chỉ cắt theo trục mà ancestor này thật sự cắt nội dung
                if (clipsX) {
                    clip.left = Math.max(clip.left, box.left);
                    clip.right = Math.min(clip.right, box.right);
                }
                if (clipsY) {
                    clip.top = Math.max(clip.top, box.top);
                    clip.bottom = Math.min(clip.bottom, box.bottom);
                }
            }

            parent = parent.parentElement;
        }

        // Viewport của document này (với iframe, đây chính là vùng hiển thị nội dung iframe)
        const viewport = applyTransform(getClientBox(doc.documentElement), transform);
        clip.left = Math.max(clip.left, viewport.left);
        clip.right = Math.min(clip.right, viewport.right);
        clip.top = Math.max(clip.top, viewport.top);
        clip.bottom = Math.min(clip.bottom, viewport.bottom);

        // Có iframe chứa document này -> tiếp tục từ thẻ iframe trong document cha
        current = getFrameElement(view);
    }

    return clip;
}

/**
 * Kiểm tra element đã "đủ nhìn thấy" trên một trục chưa.
 *  - Element nhỏ hơn vùng nhìn: phải nằm trọn trong vùng (có dung sai).
 *  - Element lớn hơn vùng nhìn (oversized): không thể nằm trọn, chỉ cần giao với vùng nhìn.
 */
function isAxisVisible(start: number, end: number, clipStart: number, clipEnd: number): boolean {
    const size = end - start;
    const clipSize = clipEnd - clipStart;

    if (size <= clipSize) {
        return start >= clipStart - VISIBLE_TOLERANCE && end <= clipEnd + VISIBLE_TOLERANCE;
    }

    return start < clipEnd && end > clipStart;
}

/**
 * Lập kế hoạch scroll cho bước 1.
 *  - needed: có cần scroll không.
 *  - block / inline: "center" cho trục mà element vừa vùng nhìn, "nearest" cho trục oversized
 *    (căn giữa element quá lớn sẽ làm lộ cả hai đầu bị cắt, không có ý nghĩa).
 */
function planIntoViewScroll(el: HTMLElement): IntoViewPlan {
    const rect = getRectInTop(el);
    const clip = getVisibleClipBox(el);

    // Vùng nhìn thấy không còn diện tích (ví dụ iframe đang nằm hẳn ngoài màn hình) -> chắc chắn cần scroll
    if (isEmptyBox(clip)) {
        return { needed: true, block: "center", inline: "center" };
    }

    const visibleX = isAxisVisible(rect.left, rect.right, clip.left, clip.right);
    const visibleY = isAxisVisible(rect.top, rect.bottom, clip.top, clip.bottom);

    const oversizedX = rect.right - rect.left > clip.right - clip.left;
    const oversizedY = rect.bottom - rect.top > clip.bottom - clip.top;

    return {
        needed: !(visibleX && visibleY),
        block: oversizedY ? "nearest" : "center",
        inline: oversizedX ? "nearest" : "center",
    };
}

/**
 * Mọi ancestor mà NGƯỜI DÙNG có thể cuộn (overflow auto / scroll / overlay và nội dung tràn), xuyên iframe.
 * Không gồm ancestor overflow: hidden (xem getLockedAncestors).
 */
function getAllScrollers(el: HTMLElement): HTMLElement[] {
    const result = new Set<HTMLElement>();
    let current: HTMLElement | null = el;

    while (current) {
        const doc = current.ownerDocument;
        const view = doc.defaultView ?? window;
        let node: HTMLElement | null = current.parentElement;

        while (node) {
            if (!isRootScroller(node)) {
                const style = view.getComputedStyle(node);
                const scrollableX = canUserScrollAxis(style, "x") && node.scrollWidth > node.clientWidth;
                const scrollableY = canUserScrollAxis(style, "y") && node.scrollHeight > node.clientHeight;
                if (scrollableX || scrollableY) result.add(node);
            }
            node = node.parentElement;
        }

        result.add((doc.scrollingElement as HTMLElement) ?? doc.documentElement);
        current = getFrameElement(view);
    }
    return [...result];
}

/** Ghi đè vị trí của `base` bằng vị trí dò được (chỉ các scroller có trong `override`). */
function mergeSnapshots(base: ScrollSnapshot, override: ScrollSnapshot | null): ScrollSnapshot {
    if (!override) return base;
    const map = new Map(override.map((s) => [s.scroller, s]));
    return base.map((s) => map.get(s.scroller) ?? s);
}

/**
 * Cuộn tay để đưa element vào vùng nhìn thấy, dùng khi scrollIntoView của trình duyệt chưa đủ
 * (ví dụ không cuộn qua iframe). Chỉ chỉnh trục nào chưa nhìn thấy.
 *
 * @returns true nếu đã phát lệnh scroll
 */
function scrollIntoViewManually(el: HTMLElement, behavior: ScrollBehavior = "smooth"): boolean {
    const clip = getVisibleClipBox(el);
    if (isEmptyBox(clip)) {
        return false; // Không có vùng nhìn thấy để căn -> bỏ qua
    }

    const rect = getRectInTop(el);
    const dx = isAxisVisible(rect.left, rect.right, clip.left, clip.right)
        ? 0
        : computeAxisDelta(rect.left, rect.right, clip.left, clip.right);
    const dy = isAxisVisible(rect.top, rect.bottom, clip.top, clip.bottom)
        ? 0
        : computeAxisDelta(rect.top, rect.bottom, clip.top, clip.bottom);

    return scrollChainBy(getScrollerChain(el), dx, dy, behavior);
}

function easeProgress(t: number): number {
    const cubic = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    return t + (cubic - t) * SCROLL_EASE_BLEND; // vẫn đơn điệu tăng
}

/**
 * Cuộn TẤT CẢ scroller tới đích trong cùng một animation rAF (tốc độ gần đều, các tầng đồng bộ).
 * Dùng scroll instant ở mỗi frame nên không bị CSS `scroll-behavior` hay easing của trình duyệt chen vào.
 * Resolve khi xong, khi bị huỷ, hoặc khi hết thời gian dự phòng.
 */
function animateScrollTo(destination: ScrollSnapshot, isCancelled: () => boolean): Promise<void> {
    const items = destination
        .map((d) => {
            const from = getScrollPosition(d.scroller);
            return { scroller: d.scroller, fx: from.x, fy: from.y, dx: d.x - from.x, dy: d.y - from.y, tx: d.x, ty: d.y };
        })
        .filter((i) => Math.abs(i.dx) >= MIN_ADJUST_PX || Math.abs(i.dy) >= MIN_ADJUST_PX);

    if (items.length === 0) return Promise.resolve();

    const distance = Math.max(...items.map((i) => Math.hypot(i.dx, i.dy)));
    const duration = clamp(distance / SCROLL_SPEED_PX_PER_MS, SCROLL_MIN_DURATION, SCROLL_MAX_DURATION);

    return new Promise((resolve) => {
        const startTime = performance.now();
        let rafId = 0;
        let timerId = 0;
        let done = false;

        const finish = (applyFinal: boolean) => {
            if (done) return;
            done = true;
            cancelAnimationFrame(rafId);
            clearTimeout(timerId);
            if (applyFinal) {
                for (const i of items) scrollScrollerTo(i.scroller, i.tx, i.ty, "instant" as ScrollBehavior);
            }
            resolve();
        };

        // rAF có thể bị throttle khi tab ở nền -> timer dự phòng để Promise luôn resolve
        timerId = window.setTimeout(() => finish(!isCancelled()), duration + 300);

        const tick = () => {
            if (done) return;
            if (isCancelled()) { finish(false); return; }

            const t = Math.min((performance.now() - startTime) / duration, 1);
            if (t >= 1) { finish(true); return; }

            const p = easeProgress(t);
            for (const i of items) {
                scrollScrollerTo(i.scroller, i.fx + i.dx * p, i.fy + i.dy * p, "instant" as ScrollBehavior);
            }
            rafId = requestAnimationFrame(tick);
        };

        rafId = requestAnimationFrame(tick);
    });
}

/* ------------------- Step 2: occlusion detection ------------------- */

/**
 * Lấy danh sách các element "độc lập" đang che điểm (x, y) của target, trong CÙNG document với target.
 * (x, y) theo toạ độ viewport của window chứa target.
 *
 * @returns
 *  - `HTMLElement[]` (có thể rỗng): đo được; rỗng nghĩa là KHÔNG bị che.
 *  - `null`: KHÔNG đo được (điểm nằm ngoài viewport, hoặc target không hit-test được,
 *    ví dụ pointer-events: none). Khác với "không bị che" nên phải phân biệt.
 */
function getBlockersAbove(
    target: HTMLElement,
    x: number,
    y: number,
    options: GetIndependentBlockersOptions = {}
): HTMLElement[] | null {
    const { includeDescendants, includeAncestors } = options;

    // Hỗ trợ Shadow DOM: dùng root chứa target (Document hoặc ShadowRoot)
    const rootNode = target.getRootNode();
    const hitRoot: DocumentOrShadowRoot =
        "elementsFromPoint" in rootNode ? (rootNode as unknown as DocumentOrShadowRoot) : target.ownerDocument;

    // 1. Stack các element tại điểm này, từ trên cùng xuống dưới
    const stack = hitRoot.elementsFromPoint(x, y) as HTMLElement[];

    // 2. Chỉ lấy các element nằm TRÊN target
    const targetIndex = stack.indexOf(target);
    if (targetIndex === -1) return null; // Không đo được
    if (targetIndex === 0) return [];    // Target nằm trên cùng -> không bị che

    const view = target.ownerDocument.defaultView;

    // 3. Loại bỏ nhiễu
    const candidates = stack.slice(0, targetIndex).filter((el) => {
        if (!includeDescendants && target.contains(el)) return false;
        if (!includeAncestors && el.contains(target)) return false;

        // Element không thể thật sự che mắt người dùng
        const style = view?.getComputedStyle(el);
        if (style && (
            style.display === "none" ||
            style.visibility === "hidden" ||
            style.opacity === "0" ||
            style.pointerEvents === "none"
        )) {
            return false;
        }
        return true;
    });

    // 4. Chỉ giữ element "ngoài cùng": bỏ element nằm bên trong một blocker khác.
    // Duyệt từ gần target nhất ra ngoài (từ cuối mảng về đầu); một lượt là đủ.
    const picked: HTMLElement[] = [];
    for (let i = candidates.length - 1; i >= 0; i--) {
        const candidate = candidates[i];
        if (!picked.some((p) => p.contains(candidate))) {
            picked.push(candidate);
        }
    }

    // Trả về theo thứ tự từ trên xuống dưới
    return picked.reverse();
}

/**
 * Kiểm tra tại điểm (x, y) có element nào đè lên target không (x, y theo toạ độ viewport của window chứa target),
 * kiểm tra ở TỪNG document trong chuỗi iframe:
 *  - document chứa target: element nằm trên target.
 *  - document cha: element nằm trên thẻ iframe tại cùng điểm đó (ví dụ sticky header của trang cha đè lên iframe).
 *
 * @returns
 *  - `true`: bị che.
 *  - `false`: không bị che.
 *  - `null`: không đo được ở document chứa target.
 *    (Ở các document cha không đo được thì bỏ qua tầng đó.)
 */
function isPointBlocked(
    target: HTMLElement,
    x: number,
    y: number,
    options: GetIndependentBlockersOptions = {}
): boolean | null {
    let current: HTMLElement = target;
    let pointX = x;
    let pointY = y;
    let isFirstLevel = true;

    while (true) { // eslint-disable-line no-constant-condition
        const view = current.ownerDocument.defaultView;
        const blockers = getBlockersAbove(current, pointX, pointY, options);

        if (blockers === null) {
            if (isFirstLevel) return null;
        } else if (blockers.length > 0) {
            return true;
        }

        // Có iframe chứa document này -> đổi điểm sang toạ độ document cha rồi kiểm tra tiếp
        const frameEl = getFrameElement(view);
        if (!frameEl) break;

        const step = getFrameStep(frameEl);
        pointX = step.ox + pointX * step.sx;
        pointY = step.oy + pointY * step.sy;

        current = frameEl;
        isFirstLevel = false;
    }

    return false;
}

/**
 * Anchor có đang bị che không: hit-test thật sự tại nhiều điểm trong PHẦN NHÌN THẤY của anchor
 * (đã trừ phần bị cắt bởi overflow / iframe / viewport). Chỉ cần một điểm bị che là coi như bị che.
 *
 * Kiểm tra nhiều điểm (không chỉ tâm) nên phát hiện được cả blocker che mép anchor.
 * Không suy đoán hình dạng hay cạnh bám của blocker, nên đúng với mọi loại blocker (header, cột sticky...).
 */
function isAnchorBlocked(anchorEl: HTMLElement): boolean {
    const visible = intersectBox(getRectInTop(anchorEl), getVisibleClipBox(anchorEl));
    if (isEmptyBox(visible)) {
        return false; // Không nhìn thấy gì: không phải chuyện bị che, bước 1 lo việc đưa vào viewport
    }

    const transform = getFrameTransform(anchorEl.ownerDocument.defaultView);
    const width = visible.right - visible.left;
    const height = visible.bottom - visible.top;

    for (const [u, v] of OCCLUSION_SAMPLES) {
        // Điểm lấy mẫu theo toạ độ frame cao nhất -> đổi về toạ độ viewport của window chứa anchor
        const x = (visible.left + width * u - transform.ox) / (transform.sx || 1);
        const y = (visible.top + height * v - transform.oy) / (transform.sy || 1);

        if (isPointBlocked(anchorEl, x, y) === true) {
            return true;
        }
    }

    return false;
}

/** Tâm của element có còn nằm trong vùng nhìn thấy không (dùng để dừng dò khi element trôi ra ngoài). */
function isCenterVisible(el: HTMLElement): boolean {
    const clip = getVisibleClipBox(el);
    const rect = getRectInTop(el);
    const cx = (rect.left + rect.right) / 2;
    const cy = (rect.top + rect.bottom) / 2;

    return cx >= clip.left && cx <= clip.right && cy >= clip.top && cy <= clip.bottom;
}

function takeScrollSnapshot(chain: HTMLElement[]): ScrollSnapshot {
    return chain.map((scroller) => {
        const position = getScrollPosition(scroller);
        return { scroller, x: position.x, y: position.y };
    });
}

function restoreScrollSnapshot(snapshot: ScrollSnapshot, behavior: ScrollBehavior = "instant" as ScrollBehavior): void {
    for (const { scroller, x, y } of snapshot) {
        scrollScrollerTo(scroller, x, y, behavior);
    }
}

function probeDirection(
    anchorEl: HTMLElement,
    chain: HTMLElement[],
    origin: ScrollSnapshot,
    ux: number,
    uy: number,
    maxDistance: number
): { distance: number; positions: ScrollSnapshot } | null {
    const trial = (distance: number): ProbeResult => {
        restoreScrollSnapshot(origin);
        if (!scrollChainBy(chain, ux * distance, uy * distance, "instant" as ScrollBehavior)) return "out";
        if (!isCenterVisible(anchorEl)) return "out";
        return isAnchorBlocked(anchorEl) ? "blocked" : "clear";
    };

    // Giai đoạn 1: quét thô theo tỉ lệ của khoảng dò tối đa
    const coarseStep = PROBE_MAX_PX / PROBE_COARSE_STEPS;
    let lo = 0;
    let hi = -1;

    for (let i = 1; i <= PROBE_COARSE_STEPS; i++) {
        const d = Math.min(coarseStep * i, maxDistance);
        const r = trial(d);

        if (r === "out") return null;          // hết đường hoặc element trôi ra ngoài
        if (r === "clear") { hi = d; break; }

        lo = d;
        if (d >= maxDistance) return null;     // chạm giới hạn cắt tỉa mà vẫn bị che
    }
    if (hi < 0) return null;

    // Giai đoạn 2: chia đôi trong (lo, hi] cho tới độ chính xác PROBE_PRECISION_PX
    while (hi - lo > PROBE_PRECISION_PX) {
        const mid = (lo + hi) / 2;
        if (trial(mid) === "clear") hi = mid;
        else lo = mid;
    }

    // Về đúng vị trí hi, rồi thêm lề
    trial(hi);
    let positions = takeScrollSnapshot(chain);
    for (let margin = PROBE_PRECISION_PX; margin <= PROBE_MARGIN_PX; margin += 4) {
        if (!scrollChainBy(chain, ux * 4, uy * 4, "instant" as ScrollBehavior)) break;
        if (!isCenterVisible(anchorEl) || isAnchorBlocked(anchorEl)) break;
        positions = takeScrollSnapshot(chain);
    }

    return { distance: hi, positions };
}

/**
 * Dò vị trí scroll giúp anchor hết bị che.
 *
 * Với mỗi trong 4 hướng: scroll instant từng bước (quét thô rồi chia đôi) dọc chuỗi scroller và đo lại bằng hit-test thật sự
 * cho đến khi hết bị che. Hướng nào chạm giới hạn scroll, làm element trôi ra khỏi vùng nhìn, hoặc quá
 * PROBE_MAX_PX mà vẫn bị che thì bỏ (ví dụ ô sticky cột trái: scroll dọc sẽ luôn trúng ô sticky của hàng kế tiếp).
 * Chọn hướng cần dịch ít nhất, cộng thêm lề PROBE_MARGIN_PX.
 *
 * Toàn bộ việc dò chạy đồng bộ trong một tác vụ (không frame nào được vẽ ở giữa), xong khôi phục vị trí ban đầu.
 *
 * @returns vị trí scroll cần cuộn tới, hoặc null nếu không bị che / không đo được / không hướng nào giúp được
 */
function findClearScrollPositions(anchorEl: HTMLElement, chain: HTMLElement[]): ScrollSnapshot | null {
    if (!isAnchorBlocked(anchorEl)) return null;

    const origin = takeScrollSnapshot(chain);
    let best: { distance: number; positions: ScrollSnapshot } | null = null;

    for (const [ux, uy] of PROBE_DIRECTIONS) {
        // Cắt tỉa: hướng này chỉ đáng dò nếu có thể ngắn hơn hướng tốt nhất hiện tại
        const limit = best ? best.distance - PROBE_PRECISION_PX : PROBE_MAX_PX;
        if (limit < PROBE_PRECISION_PX) continue;

        const result = probeDirection(anchorEl, chain, origin, ux, uy, limit);
        if (result && (!best || result.distance < best.distance)) best = result;
    }

    restoreScrollSnapshot(origin);
    return best ? best.positions : null;
}

/**
 * Tính độ lệch cần scroll trên một trục để element nằm giữa vùng an toàn.
 * Nếu element lớn hơn vùng an toàn thì căn cạnh đầu của nó vào cạnh đầu vùng an toàn.
 * @returns số dương = cần scroll tới (nội dung dịch về phía đầu), số âm = ngược lại
 */
function computeAxisDelta(start: number, end: number, safeStart: number, safeEnd: number): number {
    if (end - start > safeEnd - safeStart) {
        return start - safeStart;
    }
    return (start + end) / 2 - (safeStart + safeEnd) / 2;
}

/* --------------------------- Debug overlay --------------------------- */

const DEBUG_FRAME_PREFIX = "s7-debug-v2-";

/** Anchor đang được vẽ. Vòng rAF đọc lại rect mỗi frame. */
let debugAnchorEl: HTMLElement | null = null;
let debugDrawRaf = 0;

// /** Host nằm trong shadow root của extension, nên query document thường không thấy. */
// function getScrollDebugHost(): HTMLElement | null {
//     const fromDocument = document.getElementById(SCROLL_DEBUG_HOST_ID);
//     if (fromDocument) return fromDocument;

//     return document.getElementById(EXTENSION_ELEMENT_ID)?.shadowRoot?.getElementById(SCROLL_DEBUG_HOST_ID)
//         ?? document.getElementById(SNIPPET_ELEMENT_ID)?.shadowRoot?.getElementById(SCROLL_DEBUG_HOST_ID)
//         ?? null;
// }

function topToView(topX: number, topY: number): { x: number; y: number } {
    const view = getFrameTransform(window);
    return {
        x: (topX - view.ox) / (view.sx || 1),
        y: (topY - view.oy) / (view.sy || 1),
    };
}

function paintDebugFrame(
    host: HTMLElement,
    id: string,
    box: { left: number; top: number; width: number; height: number },
    border: string,
    background: string,
    radius = "0",
): void {
    let node = host.querySelector(`#${id}`) as HTMLDivElement | null;
    if (!node) {
        node = document.createElement("div");
        node.id = id;
        host.appendChild(node);
    }
    node.style.position = "fixed";
    node.style.boxSizing = "border-box";
    node.style.pointerEvents = "none";
    node.style.border = border;
    node.style.background = background;
    node.style.borderRadius = radius;
    node.style.left = `${box.left}px`;
    node.style.top = `${box.top}px`;
    node.style.width = `${Math.max(box.width, 0)}px`;
    node.style.height = `${Math.max(box.height, 0)}px`;
}

function removeDebugFrames(host: HTMLElement, keep: Set<string>): void {
    host.querySelectorAll<HTMLElement>(`[id^="${DEBUG_FRAME_PREFIX}"]`).forEach((node) => {
        if (!keep.has(node.id)) node.remove();
    });
}

// /** Vẽ vùng nhìn thấy và các điểm lấy mẫu của anchor vào host. */
// function drawAnchorDebug(anchorEl: HTMLElement): void {
//     const host = getScrollDebugHost();
//     if (!host) return;

//     const visible = intersectBox(getRectInTop(anchorEl), getVisibleClipBox(anchorEl));
//     if (isEmptyBox(visible)) {
//         removeDebugFrames(host, new Set());
//         return;
//     }

//     const anchorTransform = getFrameTransform(anchorEl.ownerDocument.defaultView);
//     const w = visible.right - visible.left;
//     const h = visible.bottom - visible.top;
//     const origin = topToView(visible.left, visible.top);
//     const end = topToView(visible.right, visible.bottom);
//     const keep = new Set<string>();
//     const visibleId = `${DEBUG_FRAME_PREFIX}visible`;
//     keep.add(visibleId);
//     paintDebugFrame(
//         host,
//         visibleId,
//         { left: origin.x, top: origin.y, width: end.x - origin.x, height: end.y - origin.y },
//         "2px solid #ff2d55",
//         "rgba(255, 45, 85, 0.12)",
//     );

//     OCCLUSION_SAMPLES.forEach(([u, v], index) => {
//         const x = (visible.left + w * u - anchorTransform.ox) / (anchorTransform.sx || 1);
//         const y = (visible.top + h * v - anchorTransform.oy) / (anchorTransform.sy || 1);
//         const point = topToView(
//             anchorTransform.ox + x * (anchorTransform.sx || 1),
//             anchorTransform.oy + y * (anchorTransform.sy || 1),
//         );
//         const sampleId = `${DEBUG_FRAME_PREFIX}sample-${index}`;
//         keep.add(sampleId);
//         paintDebugFrame(
//             host,
//             sampleId,
//             { left: point.x - 4, top: point.y - 4, width: 8, height: 8 },
//             "none",
//             "#00e5ff",
//             "50%",
//         );
//     });

//     removeDebugFrames(host, keep);
// }

// function ensureAnchorDebugLoop(): void {
//     if (debugDrawRaf) return;

//     const tick = () => {
//         if (!debugAnchorEl?.isConnected) {
//             const host = getScrollDebugHost();
//             if (host) removeDebugFrames(host, new Set());
//             debugAnchorEl = null;
//             debugDrawRaf = 0;
//             return;
//         }
//         drawAnchorDebug(debugAnchorEl);
//         debugDrawRaf = requestAnimationFrame(tick);
//     };

//     debugDrawRaf = requestAnimationFrame(tick);
// }

function debugAnchorBlocked(anchorEl: HTMLElement) {
    const visible = intersectBox(getRectInTop(anchorEl), getVisibleClipBox(anchorEl));
    const t = getFrameTransform(anchorEl.ownerDocument.defaultView);
    const w = visible.right - visible.left;
    const h = visible.bottom - visible.top;

    OCCLUSION_SAMPLES.forEach(([u, v]) => {
        const x = (visible.left + w * u - t.ox) / (t.sx || 1);
        const y = (visible.top + h * v - t.oy) / (t.sy || 1);
        console.log(`sample(${u},${v})`, getBlockersAbove(anchorEl, x, y));
    });
    console.log("chain", getScrollerChain(anchorEl));
    console.log("locked", getLockedAncestors(anchorEl));

    debugAnchorEl = anchorEl;
    // ensureAnchorDebugLoop();
}

/* --------------------------- Public: scroll --------------------------- */

/**
 * Cuộn để element nhìn thấy rõ và không bị che.
 *
 * Trả về Promise resolve khi toàn bộ quá trình scroll đã xong (hoặc bị lần gọi mới huỷ),
 * nên caller có thể `await` trước khi click / chụp màn hình. Nếu không cần đợi thì gọi như cũ.
 */
async function scrollToElement(htmlEle: HTMLElement, options?: IScrollToElementOptions): Promise<void> {
    // Element đã bị gỡ khỏi DOM thì không có gì để cuộn
    if (!htmlEle.isConnected) return;

    const runId = ++currentRunId;
    const isCancelled = () => runId !== currentRunId;

    const scrollTarget = options?.scrollTarget ?? ScrollTargetModeEnum.AUTO;
    const anchorEl = htmlEle;
    const targetEl = resolveScrollTarget(htmlEle, scrollTarget);

    // Scroller mà người dùng có thể cuộn
    const scrollers = [...new Set([...getAllScrollers(targetEl), ...getAllScrollers(anchorEl)])];
    // Ancestor overflow: hidden mà scrollIntoView có thể lỡ cuộn (cần khôi phục)
    const lockedAncestors = [...new Set([...getLockedAncestors(targetEl), ...getLockedAncestors(anchorEl)])];

    stopScrollChain(lastScrollChain);
    lastScrollChain = scrollers;

    const origin = takeScrollSnapshot(scrollers);
    const lockedOrigin = takeLockedSnapshot(lockedAncestors);

    // ---- Phase 1: tính vị trí đích, TOÀN BỘ instant và đồng bộ (không frame nào được vẽ) ----
    const plan = planIntoViewScroll(targetEl);
    if (plan.needed) {
        targetEl.scrollIntoView({ behavior: "instant" as ScrollBehavior, block: plan.block, inline: plan.inline });
        // scrollIntoView cuộn cả container overflow: hidden -> trả chúng về chỗ cũ
        restoreLockedSnapshot(lockedOrigin);

        if (planIntoViewScroll(targetEl).needed) {
            scrollIntoViewManually(targetEl, "instant" as ScrollBehavior);
        }
    }

    // Dò vị trí hết bị che (hàm này tự khôi phục về vị trí sau bước 1 khi dò xong)
    if (SCROLL_DEBUG) debugAnchorBlocked(anchorEl);
    const probed = findClearScrollPositions(anchorEl, getScrollerChain(anchorEl));
    const destination = mergeSnapshots(takeScrollSnapshot(scrollers), probed);

    // ---- Phase 2: về vị trí ban đầu rồi chạy MỘT animation tới đích ----
    restoreScrollSnapshot(origin);
    restoreLockedSnapshot(lockedOrigin);

    await animateScrollTo(destination, isCancelled);
    if (isCancelled()) return;

    // ---- Phase 3: kiểm chứng (hiếm khi chạy tới nhánh này) ----
    // animateScrollTo đã tự cuộn từng frame bằng instant nên không cần lệnh smooth chạy song song
    for (let i = 0; i < MAX_OCCLUSION_RETRY; i++) {
        const positions = findClearScrollPositions(anchorEl, getScrollerChain(anchorEl));
        if (!positions) break;
												   
        await animateScrollTo(positions, isCancelled);
        if (isCancelled()) return;
    }

    // Phòng hờ: các handler của trang (DataTables FixedColumns...) có thể đã đẩy scrollLeft của container bị ẩn
    restoreLockedSnapshot(lockedOrigin);
}

// /* ---------------------- Public: scroll options ---------------------- */

// /**
//  * Xác định scrollTarget dựa trên loại element và tuỳ chọn table.
//  *  - Không có tuỳ chọn table  -> SELF
//  *  - Tuỳ chọn ALL            -> CELL
//  *  - Control bên trong cell (button / checkbox / radio / input / select) -> SELF
//  *  - Bản thân là cell        -> CELL
//  *  - Còn lại                 -> SELF
//  */
// function resolveScrollTargetOptions(
//     elementModel: ElementModel | null | undefined,
//     tableOptionDetail: ElementDetailModel | undefined,
// ): IScrollToElementOptions {
//     if (!tableOptionDetail?.value) {
//         return { scrollTarget: ScrollTargetModeEnum.SELF };
//     }

//     if (tableOptionDetail.value === TableOptionValue.ALL) {
//         return { scrollTarget: ScrollTargetModeEnum.CELL };
//     }

//     const elementType = elementModel?.element_type ?? "";
//     const isInnerControl = [
//         ...buttonSelector,
//         ...checkBoxAndRadioSelector,
//         ...inputSelector,
//         ...selectSelector,
//     ].includes(elementType);

//     if (isInnerControl) {
//         return { scrollTarget: ScrollTargetModeEnum.SELF };
//     }

//     if (cellSelector.includes(elementType)) {
//         return { scrollTarget: ScrollTargetModeEnum.CELL };
//     }

//     return { scrollTarget: ScrollTargetModeEnum.SELF };
// }

/* ------------------------------ Exports ------------------------------ */
export const ScrollHelper = {
    isBefore,
    isAfter,

    getScrollableParent,
    stopScrollParent,
    scrollToElement,
    // resolveScrollTargetOptions,
};

