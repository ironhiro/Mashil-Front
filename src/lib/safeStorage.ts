/**
 * 기기 저장소(localStorage)를 예외 없이 쓴다. 저장소가 막힌 환경(쿠키 차단, 일부 사생활 보호 모드)에서는
 * 읽기는 null, 쓰기와 지우기는 아무 일도 하지 않는다: 저장만 안 될 뿐 화면은 뜬다 (lib/deviceKey.ts 와 같은 방침).
 */
export const safeStorage = {
    get(key: string): string | null {
        try {
            return localStorage.getItem(key);
        } catch {
            return null;
        }
    },
    set(key: string, value: string): void {
        try {
            localStorage.setItem(key, value);
        } catch {
            // 저장소를 못 쓰는 환경: 이 화면을 여는 동안만 유지
        }
    },
    remove(key: string): void {
        try {
            localStorage.removeItem(key);
        } catch {
            // 지울 것도 없다
        }
    },
};
