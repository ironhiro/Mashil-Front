import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { SearchField } from "./SearchField";

// 검색 칸은 입력이 300ms 멈추면 검색어를 넘긴다
const PAUSE_MS = 300;

describe("SearchField", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    const type = (text: string) => fireEvent.change(screen.getByRole("searchbox"), { target: { value: text } });
    const pause = () => act(() => vi.advanceTimersByTime(PAUSE_MS));

    it("searches a single character after the pause", () => {
        const onSearch = vi.fn();
        render(<SearchField onSearch={onSearch} />);
        type("역");
        pause();
        expect(onSearch).toHaveBeenLastCalledWith("역");
    });

    it("does not search while only a consonant is typed", () => {
        const onSearch = vi.fn();
        render(<SearchField onSearch={onSearch} />);
        type("ㅇ");
        pause();
        expect(onSearch).toHaveBeenLastCalledWith("");
    });

    it("searches the completed part when Enter is pressed mid-composition", () => {
        const onSearch = vi.fn();
        render(<SearchField onSearch={onSearch} />);
        type("광ㅎ");
        fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Enter" });
        expect(onSearch).toHaveBeenLastCalledWith("광");
    });
});
