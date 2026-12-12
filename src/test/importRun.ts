import type { ImportRun } from "../adminApi";

/** 테스트용 임포트 실행. 건수는 모두 0 이고 필요한 것만 바꿔 쓴다. */
export function importRun(over: Partial<ImportRun> = {}): ImportRun {
    return {
        id: 28, trigger: "Scheduled", status: "Succeeded", fileName: "공중화장실정보.csv", fileSizeBytes: 0, detectedEncoding: "CP949",
        normalizerVersion: "1", totalRows: 0, insertedRows: 0, updatedRows: 0, metadataOnlyRows: 0, unchangedRows: 0, skippedRows: 0,
        missingRows: 0, restoredRows: 0, removalCandidates: 0, removedRows: 0, newIssues: 0, message: null,
        startedAt: "2026-12-12T19:30:00Z", finishedAt: "2026-12-12T19:31:20Z", heartbeatAt: null, ...over,
    };
}
