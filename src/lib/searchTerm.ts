/**
 * 끝에 붙은 한글 자음·모음 낱자 (호환 자모 ㄱ~ㆎ, 첫가끝 자모).
 * 입력기가 글자를 조합하는 동안 칸에 들어온다: "역" 은 ㅇ → 여 → 역, "광화" 는 광 → 광ㅎ → 광화.
 */
const TRAILING_JAMO = /[ㄱ-ㆎᄀ-ᇿ]+$/;

/**
 * 검색 칸에 친 글자 → 찾을 검색어. 찾지 않을 입력이면 "".
 * 완성된 한 글자부터 찾는다. 조합 중인 끝 자모는 빼서, 치는 동안 0건이 번쩍이지 않게 한다.
 * SearchField 가 입력이 잠시 멈출 때와 Enter 에 부른다.
 */
export function searchTermOf(text: string): string {
    return text.trim().replace(TRAILING_JAMO, "").trim();
}
