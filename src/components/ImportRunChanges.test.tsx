import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import type { ImportRowChange, ImportRun } from "../adminApi";
import i18n from "../i18n";
import { importRun } from "../test/importRun";
import { ImportRunChanges } from "./ImportRunChanges";

const row = (over: Partial<ImportRowChange>): ImportRowChange => ({
    id: 1, kind: "Updated", sourceKey: "202638200000100028", toiletId: 7, name: "오목문화공원화장실", changes: {}, createdAt: "2026-12-12T19:31:00Z", ...over,
});

/** 서버 흉내: kind 별로 돌려줄 행 */
function serve(rows: Partial<Record<string, ImportRowChange[]>>) {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
        const kind = new URL(url, "http://localhost").searchParams.get("kind") ?? "";
        return new Response(JSON.stringify(rows[kind] ?? []), { status: 200 });
    }));
}

function show(run: ImportRun) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
        <QueryClientProvider client={client}>
            <MemoryRouter>
                <ImportRunChanges run={run} />
            </MemoryRouter>
        </QueryClientProvider>,
    );
}

describe("ImportRunChanges", () => {
    beforeEach(() => i18n.changeLanguage("ko"));
    afterEach(() => vi.unstubAllGlobals());

    it("shows each changed column with its value before and after", async () => {
        serve({ Updated: [row({ changes: { 비상벨설치여부: { before: "N", after: "Y" }, 비상벨설치장소: { before: "", after: "남자화장실" } } })] });
        show(importRun({ updatedRows: 1 }));
        expect(await screen.findByText("비상벨설치여부")).toBeInTheDocument();
        expect(screen.getByText("N → Y")).toBeInTheDocument();
        expect(screen.getByText("(빈 값) → 남자화장실")).toBeInTheDocument();
    });

    it("links the restroom to its admin page", async () => {
        serve({ Updated: [row({})] });
        show(importRun({ updatedRows: 1 }));
        expect(await screen.findByRole("link", { name: "오목문화공원화장실" })).toHaveAttribute("href", "/admin/toilets/7");
    });

    it("shows the source key when the restroom has no name left", async () => {
        serve({ Removed: [row({ kind: "Removed", toiletId: null, name: null })] });
        show(importRun({ removedRows: 1 }));
        expect(await screen.findByText("202638200000100028")).toBeInTheDocument();
        expect(screen.queryByRole("link")).not.toBeInTheDocument();
    });

    it("switches to another kind of change", async () => {
        serve({ Inserted: [row({ kind: "Inserted", name: "새 화장실" })], Missing: [row({ kind: "Missing", name: "빠진 화장실" })] });
        show(importRun({ insertedRows: 1, missingRows: 136 }));
        expect(await screen.findByText("새 화장실")).toBeInTheDocument();
        await userEvent.click(screen.getByRole("button", { name: "누락 136" }));
        expect(await screen.findByText("빠진 화장실")).toBeInTheDocument();
        expect(screen.queryByText("새 화장실")).not.toBeInTheDocument();
    });

    // 2026-12-12 이전 실행은 건수만 있고 내역이 비어 있다
    it("explains why an older run has counts but no details", async () => {
        serve({});
        show(importRun({ id: 27, updatedRows: 19 }));
        expect(await screen.findByText(/기록된 변경 내역이 없어요/)).toBeInTheDocument();
    });

    it("shows 50 restrooms at a time", async () => {
        serve({ Missing: Array.from({ length: 51 }, (_, i) => row({ id: i + 1, kind: "Missing", toiletId: i + 1, name: `화장실 ${i + 1}` })) });
        show(importRun({ missingRows: 51 }));
        expect(await screen.findByText("화장실 50")).toBeInTheDocument();
        expect(screen.queryByText("화장실 51")).not.toBeInTheDocument();
        await userEvent.click(screen.getByRole("button", { name: "더 보기" }));
        expect(screen.getByText("화장실 51")).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "더 보기" })).not.toBeInTheDocument();
    });

    // 서버가 한 번에 5,000건까지만 준다. 잘린 목록을 전부로 오해하지 않게
    it("says the list is cut off when the run changed more than the server returns", async () => {
        serve({ Inserted: [row({ kind: "Inserted" })] });
        show(importRun({ insertedRows: 53604 }));
        expect(await screen.findByText("처음 5,000건까지만 보여요.")).toBeInTheDocument();
    });

    it("says so when the list cannot be loaded", async () => {
        vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 500 })));
        show(importRun({ updatedRows: 1 }));
        expect(await screen.findByRole("alert")).toBeInTheDocument();
        expect(screen.queryByText(/기록된 변경 내역이 없어요/)).not.toBeInTheDocument();
    });
});
