import { describe, expect, it } from "vitest";
import { evaluateOpenStatus } from "./openStatusEval";
import type { ScheduleTuple } from "./openStatusEval";

// 서버 tests/Mashil.Import.Tests/OpenStatusEvaluatorTests.cs 와 같은 경우를 옮겼다.
// 판정식이 서버와 기기에 하나씩 있으므로 한쪽에 경우를 더하면 다른 쪽에도 더한다.

/** KST 시각 → epoch ms (KST 는 UTC+9, 서머타임 없음) */
const kst = (y: number, m: number, d: number, h: number, mi = 0) => Date.UTC(y, m - 1, d, h - 9, mi);
const noHoliday = () => false;

const MON = 1, TUE = 2, WED = 3, THU = 4, FRI = 5, SAT = 6, SUN = 7, HOLIDAY = 8;
const open = (day: number, from: string, to: string): ScheduleTuple => [day, toMin(from), toMin(to), 0];
const closed = (day: number): ScheduleTuple => [day, null, null, 1];
function toMin(hhmm: string): number {
    const [h, m] = hhmm.split(":").map(Number);
    return h * 60 + m;
}

// "월-금06:00~22:00 토-일09:00~18:00 공휴일 휴관"
const olympic: ScheduleTuple[] = [
    ...[MON, TUE, WED, THU, FRI].map((d) => open(d, "06:00", "22:00")),
    ...[SAT, SUN].map((d) => open(d, "09:00", "18:00")),
    closed(HOLIDAY),
];

// 2026-11-14 은 토요일
const satMorning = kst(2026, 11, 14, 10);
const satEvening = kst(2026, 11, 14, 20, 40);
const sunNight = kst(2026, 11, 15, 1);

describe("evaluateOpenStatus", () => {
    it("is open within the range and reports the closing time", () => {
        const s = evaluateOpenStatus("Scheduled", olympic, satMorning, noHoliday);
        expect(s.kind).toBe("Open");
        expect(s.closesAt).toBe("18:00");
        expect(s.label).toBe("영업중 · 18:00까지");
    });

    it("is closed after hours and reports tomorrow's opening", () => {
        const s = evaluateOpenStatus("Scheduled", olympic, satEvening, noHoliday);
        expect(s.kind).toBe("Closed");
        expect(s.nextOpen).toEqual({ daysFromToday: 1, day: "Sun", at: "09:00" });
    });

    it("uses the holiday rule when the date is a holiday", () => {
        const s = evaluateOpenStatus("Scheduled", olympic, satMorning, (k) => k === "2026-11-14");
        expect(s.kind).toBe("Closed");
    });

    it("skips a closed day when finding the next opening", () => {
        // 일요일 폐쇄 → 토요일 밤에는 월요일 08:00
        const schedules = [MON, TUE, WED, THU, FRI, SAT].map((d) => open(d, "08:00", "19:00")).concat([closed(SUN)]);
        const s = evaluateOpenStatus("Scheduled", schedules, satEvening, noHoliday);
        expect(s.nextOpen).toEqual({ daysFromToday: 2, day: "Mon", at: "08:00" });
    });

    it("is open exactly at the opening minute and closed exactly at the closing minute", () => {
        expect(evaluateOpenStatus("Scheduled", olympic, kst(2026, 11, 14, 9), noHoliday).kind).toBe("Open");
        expect(evaluateOpenStatus("Scheduled", olympic, kst(2026, 11, 14, 8, 59), noHoliday).kind).toBe("Closed");
        expect(evaluateOpenStatus("Scheduled", olympic, kst(2026, 11, 14, 17, 59), noHoliday).kind).toBe("Open");
        expect(evaluateOpenStatus("Scheduled", olympic, kst(2026, 11, 14, 18), noHoliday).kind).toBe("Closed");
    });

    it("keeps an overnight range open after midnight", () => {
        const everyNight = [MON, TUE, WED, THU, FRI, SAT, SUN].map((d) => open(d, "22:00", "02:00"));
        const s = evaluateOpenStatus("Scheduled", everyNight, sunNight, noHoliday);
        expect(s.kind).toBe("Open");
        expect(s.closesAt).toBe("02:00");
    });

    it("counts yesterday's overnight range when today has no rule", () => {
        // 금·토만 22:00~02:00 → 일요일 01:00 은 토요일 구간이 이어지는 중 (QA 2026-12-02: Unknown 으로 나왔다)
        const friSat = [open(FRI, "22:00", "02:00"), open(SAT, "22:00", "02:00")];
        expect(evaluateOpenStatus("Scheduled", friSat, sunNight, noHoliday)).toMatchObject({ kind: "Open", closesAt: "02:00" });
        // 02:00 에 닫힌 뒤에는 일요일 정보가 없으니 모름
        expect(evaluateOpenStatus("Scheduled", friSat, kst(2026, 11, 15, 2), noHoliday).kind).toBe("Unknown");
    });

    it("is unknown on a day the partial schedule does not cover", () => {
        const monWedFri = [MON, WED, FRI].map((d) => open(d, "09:00", "18:00"));
        expect(evaluateOpenStatus("Scheduled", monWedFri, satMorning, noHoliday).kind).toBe("Unknown");
    });

    it("closes a weekday-only schedule on a weekday public holiday", () => {
        // 2026-09-24 (목) 추석 연휴. 서버 파서는 "평일 09:00~18:00" 을 토·일·공휴일 휴무로 함께 펼친다
        // (OpeningHoursParser: 평일 시간만 있으면 주말과 법정공휴일은 휴무)
        const weekdays = [MON, TUE, WED, THU, FRI].map((d) => open(d, "09:00", "18:00")).concat([closed(SAT), closed(SUN), closed(HOLIDAY)]);
        const s = evaluateOpenStatus("Scheduled", weekdays, kst(2026, 9, 24, 11), (k) => k === "2026-09-24");
        expect(s.kind).toBe("Closed");
        expect(s.nextOpen).toEqual({ daysFromToday: 1, day: "Fri", at: "09:00" });
    });

    it.each([
        ["AlwaysOpen", "AlwaysOpen"],
        ["NotOpen", "Unknown"],
        ["Irregular", "Unknown"],
        ["FollowsFacility", "Unknown"],
        ["Unknown", "Unknown"],
    ] as const)("maps status %s to %s", (status, kind) => {
        expect(evaluateOpenStatus(status, [], satMorning, noHoliday).kind).toBe(kind);
    });
});
