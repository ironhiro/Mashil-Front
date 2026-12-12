import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import i18n from "../i18n";
import { ErrorBoundary } from "./ErrorBoundary";

/** 배포로 예전 코드 파일이 사라졌거나 연결이 끊겨 화면 코드를 못 받은 상황 */
function Broken(): never {
    throw new TypeError("Failed to fetch dynamically imported module");
}

describe("ErrorBoundary", () => {
    beforeEach(() => {
        void i18n.changeLanguage("ko");
        vi.spyOn(console, "error").mockImplementation(() => undefined);
        vi.stubGlobal("reportError", vi.fn());
    });
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    // 2026-12-13 점검: 관리 화면 코드를 못 받으면 앱 전체가 빈 화면이 됐다
    it("shows a message and a way out instead of a blank screen", () => {
        render(<ErrorBoundary><Broken /></ErrorBoundary>);
        expect(screen.getByRole("heading", { name: "화면을 열지 못했어요" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "다시 시도" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "홈으로" })).toHaveAttribute("href", "/");
    });

    it("shows the next screen after moving to another path", () => {
        const { rerender } = render(<ErrorBoundary resetKey="/admin"><Broken /></ErrorBoundary>);
        rerender(<ErrorBoundary resetKey="/me"><p>내 정보</p></ErrorBoundary>);
        expect(screen.getByText("내 정보")).toBeInTheDocument();
    });

    it("reloads the app on retry when the server answers", async () => {
        vi.stubGlobal("fetch", vi.fn(async () => new Response("{}")));
        const reload = vi.fn();
        render(<ErrorBoundary onReload={reload}><Broken /></ErrorBoundary>);
        await userEvent.click(screen.getByRole("button", { name: "다시 시도" }));
        expect(reload).toHaveBeenCalledOnce();
    });

    // 끊긴 채로 새로고침하면 웹뷰의 오류 페이지로 넘어가 앱으로 돌아올 길이 없다
    it("stays and asks to check the connection when retrying offline", async () => {
        vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("Failed to fetch"); }));
        const reload = vi.fn();
        render(<ErrorBoundary onReload={reload}><Broken /></ErrorBoundary>);
        await userEvent.click(screen.getByRole("button", { name: "다시 시도" }));
        expect(await screen.findByRole("alert")).toHaveTextContent("인터넷 연결을 확인한 뒤 다시 시도해 주세요.");
        expect(reload).not.toHaveBeenCalled();
    });

    // React 가 잡은 오류는 전역 error 이벤트로 가지 않아 Sentry 가 놓친다
    it("still reports the error to monitoring", () => {
        render(<ErrorBoundary><Broken /></ErrorBoundary>);
        expect(window.reportError).toHaveBeenCalledWith(expect.any(TypeError));
    });
});
