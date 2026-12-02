import type { ReactNode } from "react";

/** a signage plate with three cells that fill one at a time (departure-board stiff, still under reduced motion) */
export function LoadingPlate({ label }: { label: ReactNode }) {
    return (
        <div className="loading-plate" role="status" aria-live="polite">
            <span className="loading-cells" aria-hidden="true">
                <span />
                <span />
                <span />
            </span>
            <span>{label}</span>
        </div>
    );
}

/** 화면 한가운데에 로딩 판 하나 (상세, 방향 안내, 처음 여는 화면) */
export function PageLoadingPlate({ label }: { label: ReactNode }) {
    return (
        <div className="page-loading">
            <LoadingPlate label={label} />
        </div>
    );
}

/** 찾는 동안 목록 자리에 두는 안내판 줄 모양의 자리 표시 (받고 나서 줄이 밀려 내려오지 않게) */
export function BoardSkeleton({ rows = 4 }: { rows?: number }) {
    return (
        <div className="board-skeleton" aria-hidden="true">
            {Array.from({ length: rows }, (_, i) => (
                <div key={i} className="board-row is-skeleton">
                    <span />
                    <span />
                    <span />
                </div>
            ))}
        </div>
    );
}
