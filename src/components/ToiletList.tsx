import { useTranslation } from "react-i18next";
import type { ToiletNear } from "../api";
import { BoardRowContent } from "./BoardRow";
import { BoardSkeleton } from "./LoadingPlate";

interface Props {
    toilets: ToiletNear[];
    /** 필터 적용 전 전체 개수. 같으면 필터가 걸리지 않은 것으로 보고 안내하지 않음. */
    totalBeforeFilter?: number;
    /** 아직 찾는 중 (받은 목록이 없음). "총 0곳"과 "없어요" 대신 찾는 중이라고 알린다 */
    loading?: boolean;
    selectedId: number | null;
    onSelect: (t: ToiletNear) => void;
}

/**
 * 근처 안내판 (시그니처) — 출발 안내판처럼 잉크 띠 위에 거리순으로.
 * 한 행: 거리(잉크, 크게), 이름과 시설, 오른쪽 끝에 상태. 행을 누르면 상세로.
 */
export function ToiletList({ toilets, totalBeforeFilter, loading = false, selectedId, onSelect }: Props) {
    const { t } = useTranslation();
    const filtered = !loading && totalBeforeFilter !== undefined && totalBeforeFilter !== toilets.length;

    return (
        <section className="board" aria-labelledby="board-title">
            <div className="board-head">
                <h2 id="board-title" style={{ fontSize: "inherit", fontWeight: 800, letterSpacing: 0, maxWidth: "none" }}>
                    {/* 필터·반경을 바꿔 개수가 달라지면 스크린리더가 조용히 읽는다 */}
                    <span role="status">{loading ? t("map.findingPlaces") : t("list.total", { count: toilets.length })}</span>
                </h2>
                {filtered ? <span>{t("list.filtered", { total: totalBeforeFilter!.toLocaleString() })}</span> : <span aria-hidden="true" className="board-spacer" />}
                <span className="end">{t("list.stateHead")}</span>
            </div>

            {loading ? (
                // 찾는 동안에는 빈 판 대신 안내판 줄 모양의 자리 표시를 둔다 (받고 나서 줄이 밀려 내려오지 않게)
                <BoardSkeleton />
            ) : toilets.length === 0 ? (
                // 조건을 걸어서 0곳인 것과 이 근처에 아예 없는 것은 할 수 있는 일이 다르다
                <p className="board-empty">{t(filtered ? "list.empty" : "list.emptyNearby")}</p>
            ) : (
                <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
                    {toilets.map((toilet) => (
                        <li key={toilet.id}>
                            <button
                                type="button"
                                className="board-row"
                                aria-current={toilet.id === selectedId ? "true" : undefined}
                                onClick={() => onSelect(toilet)}
                            >
                                <BoardRowContent toilet={toilet} />
                            </button>
                        </li>
                    ))}
                </ol>
            )}
        </section>
    );
}
