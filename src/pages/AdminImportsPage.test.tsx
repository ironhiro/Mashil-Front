import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import type { ImportRun } from "../adminApi";
import i18n from "../i18n";
import { importRun } from "../test/importRun";
import { AdminImportsPage } from "./AdminImportsPage";

function show(run: ImportRun) {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
        const body = url.includes("/changes")
            ? [{ id: 1, kind: "Missing", sourceKey: "A-1", toiletId: 7, name: "빠진 화장실", changes: {}, createdAt: run.startedAt }]
            : url.includes("/import-runs") ? [run] : [];
        return new Response(JSON.stringify(body), { status: 200 });
    }));
    render(
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
            <MemoryRouter>
                <AdminImportsPage />
            </MemoryRouter>
        </QueryClientProvider>,
    );
}

describe("AdminImportsPage", () => {
    beforeEach(() => i18n.changeLanguage("ko"));
    afterEach(() => vi.unstubAllGlobals());

    const runButton = () => screen.findByRole("button", { name: /#28/ });

    // 2026-12-13 점검: 실행 30개가 다 펼쳐져 있어 화면이 약 2만 px 였다
    it("lists a run as one line with what changed, details closed", async () => {
        show(importRun({ insertedRows: 26, missingRows: 136 }));
        expect(await runButton()).toHaveAttribute("aria-expanded", "false");
        expect(await runButton()).toHaveTextContent(/신규 26.*누락 136/);
        expect(screen.queryByText("전체 행")).not.toBeInTheDocument();
    });

    it("opens the details and the changes of a run", async () => {
        show(importRun({ missingRows: 1 }));
        await userEvent.click(await runButton());
        expect(screen.getByText("전체 행")).toBeInTheDocument();
        await userEvent.click(screen.getByRole("button", { name: "변경 내역 보기" }));
        expect(await screen.findByText("빠진 화장실")).toBeInTheDocument();
        await userEvent.click(screen.getByRole("button", { name: "접기" }));
        expect(screen.queryByText("빠진 화장실")).not.toBeInTheDocument();
    });

    // 관리자가 결정해야 하는 실행은 놓치지 않게 펼쳐 둔다
    it("keeps a run that waits for approval open", async () => {
        show(importRun({ status: "PendingApproval", removalCandidates: 900 }));
        expect(await screen.findByRole("button", { name: "삭제 승인" })).toBeInTheDocument();
    });

    it("shows why a run failed without opening it", async () => {
        show(importRun({ status: "Failed", message: "다운로드 실패: 시간 초과" }));
        expect(await runButton()).toHaveTextContent("다운로드 실패: 시간 초과");
    });

    it("offers no changes for a run that changed nothing", async () => {
        show(importRun({ status: "Skipped" }));
        await userEvent.click(await runButton());
        expect(screen.queryByRole("button", { name: "변경 내역 보기" })).not.toBeInTheDocument();
    });

    // 변경 건수에서 빠진 행이 어디로 갔는지 보이게 한다
    it("counts metadata-only rows apart from changed rows", async () => {
        show(importRun({ updatedRows: 32, metadataOnlyRows: 42 }));
        await userEvent.click(await runButton());
        expect(screen.getByText("메타만 변경", { selector: "dt" }).nextElementSibling).toHaveTextContent("42");
    });
});
