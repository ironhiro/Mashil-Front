import { Fragment, useState } from "react";
import { Box, Button, Link, ToggleButton } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link as RouterLink } from "react-router-dom";
import { IMPORT_CHANGES_LIMIT, fetchImportRunChanges } from "../adminApi";
import type { ImportChangeKind, ImportRowChange, ImportRun } from "../adminApi";
import { importChangeKinds } from "../lib/importChanges";
import { AdminError, Loading } from "./AdminParts";

const KIND_LABEL = {
    Inserted: "adminConsole.colInserted",
    Updated: "adminConsole.colUpdated",
    MetadataOnly: "adminConsole.colMetadataOnly",
    Missing: "adminConsole.colMissing",
    Restored: "adminConsole.colRestored",
    Removed: "adminConsole.colRemoved",
} as const satisfies Record<ImportChangeKind, string>;

/** 한 번에 그리는 화장실 수. 누락이 수백 곳인 날도 있다 */
const PAGE = 50;

/** 실행 1회가 화장실별로 남긴 변경 내역 (DATA-23). 종류를 골라 보고, 변경은 원본 컬럼마다 앞뒤 값을 보여 준다. */
export function ImportRunChanges({ run }: { run: ImportRun }) {
    const { t } = useTranslation();
    const kinds = importChangeKinds(run);
    const [picked, setPicked] = useState<ImportChangeKind | null>(null);
    const current = kinds.find((k) => k.kind === picked) ?? kinds[0];
    if (!current) return null;
    return (
        <Box sx={{ mt: 1 }}>
            <Box role="group" aria-label={t("adminConsole.changeKind")} sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                {kinds.map(({ kind, count }) => (
                    <ToggleButton key={kind} value={kind} selected={kind === current.kind} onChange={() => setPicked(kind)}>
                        {t(KIND_LABEL[kind])} {count.toLocaleString()}
                    </ToggleButton>
                ))}
            </Box>
            <ChangeList key={current.kind} runId={run.id} kind={current.kind} count={current.count} />
        </Box>
    );
}

function ChangeList({ runId, kind, count }: { runId: number; kind: ImportChangeKind; count: number }) {
    const { t } = useTranslation();
    const [shown, setShown] = useState(PAGE);
    const q = useQuery({ queryKey: ["admin", "import-runs", runId, "changes", kind], queryFn: () => fetchImportRunChanges(runId, kind) });
    if (q.isLoading) return <Box sx={{ mt: 1.5 }}><Loading /></Box>;
    if (q.error) return <Box sx={{ mt: 1.5 }}><AdminError error={q.error} fallback={t("adminConsole.loadFailed")} /></Box>;
    if (!q.data?.length) return <p className="board-meta">{t("adminConsole.changesEmpty")}</p>;
    return (
        <>
            {count > IMPORT_CHANGES_LIMIT && (
                <p className="board-meta">{t("adminConsole.changesCapped", { n: IMPORT_CHANGES_LIMIT.toLocaleString() })}</p>
            )}
            <Box component="ul" sx={{ listStyle: "none", m: 0, mt: 1, p: 0 }}>
                {q.data.slice(0, shown).map((c) => <ChangeItem key={c.id} change={c} />)}
            </Box>
            {q.data.length > shown && (
                <Button size="small" variant="text" sx={{ mt: 1 }} onClick={() => setShown((n) => n + PAGE)}>
                    {t("adminConsole.loadMore")}
                </Button>
            )}
        </>
    );
}

function ChangeItem({ change }: { change: ImportRowChange }) {
    const { t } = useTranslation();
    const value = (v: string | null) => v || t("adminConsole.emptyRaw");
    const columns = Object.entries(change.changes);
    return (
        <Box component="li" sx={{ pt: 1, pb: columns.length ? 0.5 : 1, borderBottom: columns.length ? 0 : "var(--rule-hair) solid var(--color-rule)", overflowWrap: "anywhere" }}>
            {change.toiletId !== null ? (
                <Link component={RouterLink} to={`/admin/toilets/${change.toiletId}`} sx={{ fontWeight: 800 }}>
                    {change.name || change.sourceKey}
                </Link>
            ) : (
                <span style={{ fontWeight: 800 }}>{change.name || change.sourceKey}</span>
            )}
            {columns.length > 0 && (
                <dl className="facts">
                    {columns.map(([column, { before, after }]) => (
                        <Fragment key={column}>
                            <dt>{column}</dt>
                            <dd>{`${value(before)} → ${value(after)}`}</dd>
                        </Fragment>
                    ))}
                </dl>
            )}
        </Box>
    );
}
