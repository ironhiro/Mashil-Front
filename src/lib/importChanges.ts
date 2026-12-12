import type { ImportChangeKind, ImportRun } from "../adminApi";

/**
 * 실행에 있었던 변경 종류와 건수. 없던 종류는 빼고, 덜 중요한 메타만 변경은 맨 뒤에 둔다.
 * 화장실별 내역이 없는 실행은 빈 목록: 재정규화(건수만 센다)와 아직 도는 중인 실행.
 */
export function importChangeKinds(run: ImportRun): { kind: ImportChangeKind; count: number }[] {
    if (run.trigger === "Renormalize" || run.status === "Running") return [];
    const all: { kind: ImportChangeKind; count: number }[] = [
        { kind: "Inserted", count: run.insertedRows },
        { kind: "Updated", count: run.updatedRows },
        { kind: "Missing", count: run.missingRows },
        { kind: "Restored", count: run.restoredRows },
        { kind: "Removed", count: run.removedRows },
        { kind: "MetadataOnly", count: run.metadataOnlyRows },
    ];
    return all.filter((k) => k.count > 0);
}

/** 변경 종류 → 화면 문구 키 */
export const IMPORT_CHANGE_LABEL = {
    Inserted: "adminConsole.colInserted",
    Updated: "adminConsole.colUpdated",
    MetadataOnly: "adminConsole.colMetadataOnly",
    Missing: "adminConsole.colMissing",
    Restored: "adminConsole.colRestored",
    Removed: "adminConsole.colRemoved",
} as const satisfies Record<ImportChangeKind, string>;
