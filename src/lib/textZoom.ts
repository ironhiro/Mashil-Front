/**
 * 시스템 글꼴 배율 맞추기.
 *
 * 안드로이드 웹뷰는 시스템 "글꼴 크기" 배율을 화면의 모든 글자에 그대로 곱한다 (textZoom). 칸 크기는 그대로인데
 * 글자만 커져서, 배율 2.0 이면 제목이 세 줄로 꺾이고 거리 판의 숫자가 칸을 넘는다 (QA 2026-12-02).
 * 안드로이드 14 의 글꼴 배율은 원래 큰 글자일수록 덜 키운다. 여기서도 그렇게 한다:
 * 실제 배율을 재서 `--text-zoom` 에 두고, 글자 크기 토큰이 크기 단계마다 정한 상한까지만 커지게 나눈다
 * (styles/tokens.css 의 `--tz-s`, `--tz-m`, `--tz-l`).
 */

const PROBE_TEXT = "0000000000";
const PROBE_PX = 100;
const PROBE_LANG = "en";

/** 지금 적용된 글자 배율 (1 = 배율 없음). 잴 수 없으면 1 */
export function measureTextZoom(): number {
    try {
        const host = document.body ?? document.documentElement;
        const probe = document.createElement("span");
        probe.textContent = PROBE_TEXT;
        probe.setAttribute("aria-hidden", "true");
        // 문서 언어가 한국어면 DOM 은 monospace 를 한글 고정폭 글꼴로 풀고, 문서 밖의 canvas 는 라틴 글꼴로 푼다.
        // 숫자 폭이 달라(데스크톱 Chromium 에서 500 대 550) 배율이 없는데도 0.91 로 재졌다: 두 쪽 다 같은 언어로 잰다
        probe.lang = PROBE_LANG;
        probe.style.cssText =
            `position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;letter-spacing:0;` +
            `font:normal ${PROBE_PX}px/1 monospace;font-variant:normal;font-feature-settings:normal;`;
        host.appendChild(probe);
        const shownWidth = probe.getBoundingClientRect().width;
        const computedPx = parseFloat(getComputedStyle(probe).fontSize);
        host.removeChild(probe);

        // 엔진마다 배율이 드러나는 곳이 다르다: 계산된 글자 크기, 또는 그려진 폭 (canvas 는 배율을 받지 않는다)
        const candidates: number[] = [];
        if (computedPx > 0) candidates.push(computedPx / PROBE_PX);
        const canvas = document.createElement("canvas");
        canvas.lang = PROBE_LANG;
        const ctx = canvas.getContext("2d");
        if (ctx && shownWidth > 0) {
            ctx.font = `normal ${PROBE_PX}px monospace`;
            const base = ctx.measureText(PROBE_TEXT).width;
            if (base > 0) candidates.push(shownWidth / base);
        }
        // 1 에서 가장 먼 값이 실제 배율 (나머지는 배율이 드러나지 않아 1 로 나온 것)
        let zoom = 1;
        for (const c of candidates) {
            if (Number.isFinite(c) && c > 0.5 && c < 4 && Math.abs(c - 1) > Math.abs(zoom - 1)) zoom = c;
        }
        // 잰 값의 작은 흔들림(글꼴 힌팅)은 배율로 보지 않는다. 1 보다 작은 값도 배율 없음으로 둔다:
        // 글자를 줄이는 설정에는 맞출 것이 없고, 잘못 잰 값이면 글자가 오히려 커진다
        return zoom < 1.04 ? 1 : Math.round(zoom * 100) / 100;
    } catch {
        return 1;
    }
}

function apply(): void {
    document.documentElement.style.setProperty("--text-zoom", String(measureTextZoom()));
}

/** 시작할 때 한 번 재고, 설정을 바꾸고 돌아왔을 때(화면이 다시 보일 때) 다시 잰다 */
export function watchTextZoom(): void {
    apply();
    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") apply();
    });
    window.addEventListener("pageshow", apply);
}
