import { describe, expect, it } from "vitest";
import { importRun } from "../test/importRun";
import { importChangeKinds } from "./importChanges";

describe("importChangeKinds", () => {
    it("lists only the kinds that happened, metadata-only last", () => {
        const run = importRun({ metadataOnlyRows: 42, insertedRows: 26, updatedRows: 32, missingRows: 27 });
        expect(importChangeKinds(run)).toEqual([
            { kind: "Inserted", count: 26 },
            { kind: "Updated", count: 32 },
            { kind: "Missing", count: 27 },
            { kind: "MetadataOnly", count: 42 },
        ]);
    });

    it("is empty when nothing changed", () => {
        expect(importChangeKinds(importRun({ status: "Skipped" }))).toEqual([]);
    });

    // 재정규화는 updatedRows 를 세지만 서버가 화장실별 내역은 남기지 않는다
    it("is empty for a renormalize run, which records no per-restroom changes", () => {
        expect(importChangeKinds(importRun({ trigger: "Renormalize", updatedRows: 500 }))).toEqual([]);
    });

    // 도는 중에는 내역이 배치마다 늘어나서, 열면 일부만 보인다
    it("is empty while the run is still going", () => {
        expect(importChangeKinds(importRun({ status: "Running", updatedRows: 3 }))).toEqual([]);
    });
});
