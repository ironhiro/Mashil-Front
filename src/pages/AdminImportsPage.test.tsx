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

    it("opens and closes the changes of a run", async () => {
        show(importRun({ missingRows: 1 }));
        await userEvent.click(await screen.findByRole("button", { name: "변경 내역 보기" }));
        expect(await screen.findByText("빠진 화장실")).toBeInTheDocument();
        await userEvent.click(screen.getByRole("button", { name: "접기" }));
        expect(screen.queryByText("빠진 화장실")).not.toBeInTheDocument();
    });

    it("offers no changes for a run that changed nothing", async () => {
        show(importRun({ status: "Skipped" }));
        expect(await screen.findByText(/#28/)).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "변경 내역 보기" })).not.toBeInTheDocument();
    });

    // 변경 건수에서 빠진 행이 어디로 갔는지 보이게 한다
    it("counts metadata-only rows apart from changed rows", async () => {
        show(importRun({ updatedRows: 32, metadataOnlyRows: 42 }));
        expect((await screen.findByText("메타만 변경")).nextElementSibling).toHaveTextContent("42");
    });
});
