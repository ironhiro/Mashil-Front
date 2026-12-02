import { describe, expect, it } from "vitest";
import { searchTermOf } from "./searchTerm";

describe("searchTermOf", () => {
    it("is empty for empty or blank input", () => {
        expect(searchTermOf("")).toBe("");
        expect(searchTermOf("   ")).toBe("");
    });

    it("trims the outer spaces", () => {
        expect(searchTermOf("  광화문 ")).toBe("광화문");
    });

    it("keeps the inner spaces", () => {
        expect(searchTermOf("세종 대로")).toBe("세종 대로");
    });

    // "역", "숲" 처럼 한 글자로도 찾을 만한 이름이 많다. 전에는 두 글자부터라 한 글자에 아무 반응이 없었다 (QA 2026-12-02)
    it("searches from a single complete character", () => {
        expect(searchTermOf("역")).toBe("역");
        expect(searchTermOf(" 숲 ")).toBe("숲");
        expect(searchTermOf("A")).toBe("A");
    });

    // "역" 을 치는 동안 칸에는 ㅇ → 여 → 역 이 차례로 들어온다. 자음·모음 하나로 찾으면 "맞는 곳이 없어요" 가 번쩍인다
    it("does not search a lone consonant or vowel while composing Hangul", () => {
        expect(searchTermOf("ㅇ")).toBe("");
        expect(searchTermOf("ㅏ")).toBe("");
        expect(searchTermOf(" ㄱ ")).toBe("");
    });

    // "광화" 를 치는 중에는 칸이 "광ㅎ" 가 된다. 그대로 찾으면 0건이 번쩍이므로 완성된 앞 글자로 찾는다
    it("drops a trailing consonant or vowel that is still being composed", () => {
        expect(searchTermOf("광ㅎ")).toBe("광");
        expect(searchTermOf("세종 ㄷ")).toBe("세종");
        expect(searchTermOf("서울ㅇㅕ")).toBe("서울");
    });
});
