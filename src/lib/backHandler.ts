/**
 * Android 뒤로 가기 (Material 3): 열린 시트·대화상자·메뉴가 있으면 페이지를 넘기기 전에 그것부터 닫는다.
 *
 * 앱은 뒤로 가기를 받으면 먼저 `window.__mashilBack()` 을 부르고, true 면 거기서 멈춘다 (false 면 웹 history 뒤로).
 * MUI 의 모든 모달(Drawer·Dialog·Menu·Popover)은 Esc 로 닫히므로, 맨 위 모달에 Esc 를 보내 각자의 onClose 를 그대로 쓴다.
 * 바쁜 대화상자처럼 Esc 를 막아 둔 창도 "처리함"으로 본다 (그 뒤 페이지가 넘어가 버리지 않게).
 *
 * 모달이 아닌 채 화면에 펼쳐진 것(홈의 묶음 마커 목록, 고른 화장실 카드)은 `useBackCloser` 로 닫는 법을 알려 둔다.
 * 그러지 않으면 홈에서는 넘길 기록이 없어 뒤로 키가 곧바로 앱 종료 안내로 간다 (QA 2026-12-02).
 */
import { useEffect, useRef } from "react";

/** 나중에 등록한 것부터 묻는다. 닫았으면 true */
const closers: (() => boolean)[] = [];

function closeTopPanel(): boolean {
    for (let i = closers.length - 1; i >= 0; i--) {
        if (closers[i]()) return true;
    }
    return false;
}

/**
 * 뒤로 키가 이 화면에 펼쳐진 것을 먼저 닫게 한다. `close` 는 닫은 것이 있으면 true, 닫을 것이 없으면 false.
 */
export function useBackCloser(close: () => boolean) {
    const latest = useRef(close);
    useEffect(() => {
        latest.current = close;
    });
    useEffect(() => {
        const fn = () => latest.current();
        closers.push(fn);
        return () => {
            const i = closers.indexOf(fn);
            if (i >= 0) closers.splice(i, 1);
        };
    }, []);
}

function closeTopModal(): boolean {
    const modals = document.querySelectorAll<HTMLElement>(".MuiModal-root:not(.MuiModal-hidden)");
    const top = modals[modals.length - 1];
    if (!top) return false;
    top.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true, cancelable: true }));
    return true;
}

declare global {
    interface Window {
        __mashilBack?: () => boolean;
    }
}

export function installBackHandler() {
    window.__mashilBack = () => closeTopModal() || closeTopPanel();
}
