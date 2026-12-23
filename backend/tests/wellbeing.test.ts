import { due, MINUTE, NOTHING, passLimit, snooze, startBreak, startOver, tick, Usage } from "../../extensions/wellbeing/usage";

const start = new Date(2026, 11, 23, 12).getTime();
// Active for some time, checked every 5 seconds
const run = (usage: Usage, from: number, ms: number, active = true): Usage => {
    for (let now = from; now <= from + ms; now += 5000) usage = tick(usage, now, active ? now : 0);
    return usage;
};
const begin = tick(NOTHING, start, start);

describe("wellbeing", () => {
    it("reminds after the interval, once snoozed after five more minutes, and starts over when skipped", () => {
        const almost = run(begin, start, 29 * MINUTE);
        expect(due(almost, 30 * MINUTE, 0)).toBeNull();
        const ready = run(almost, start + 29 * MINUTE, MINUTE);
        expect(due(ready, 30 * MINUTE, 0)).toBe("break");
        expect(due(ready, 0, 0)).toBeNull();
        const later = snooze(ready, 30 * MINUTE);
        expect(due(later, 30 * MINUTE, 0)).toBeNull();
        expect(due(run(later, start + 30 * MINUTE, 5 * MINUTE), 30 * MINUTE, 0)).toBe("break");
        expect(due(startOver(ready), 30 * MINUTE, 0)).toBeNull();
    });

    it("does not count time away, and treats five minutes away as a break", () => {
        const worked = run(begin, start, 20 * MINUTE);
        const read = run(worked, start + 20 * MINUTE, 4 * MINUTE, false);
        expect(read.stretch / MINUTE).toBeCloseTo(22, 0);
        const away = run(worked, start + 20 * MINUTE, 6 * MINUTE, false);
        expect(away.stretch).toBe(0);
        expect(away.today / MINUTE).toBeCloseTo(22, 0);
        // Asleep, then woken by a key press
        const woken = tick(worked, start + 24 * MINUTE, start + 24 * MINUTE);
        expect(woken.stretch - worked.stretch).toBeLessThanOrEqual(MINUTE / 2);
    });

    it("does not count twice with two tabs, or during a break or a reminder", () => {
        let usage = begin;
        for (let now = start; now <= start + 10 * MINUTE; now += 5000) usage = tick(tick(usage, now, now), now + 2000, now + 2000);
        expect(usage.today / MINUTE).toBeCloseTo(10, 0);
        expect(run(startBreak(begin, start, 5 * MINUTE), start, 4 * MINUTE).today).toBe(0);
        expect(run({ ...begin, asking: "break" }, start, 4 * MINUTE).today).toBe(0);
    });

    it("mentions the daily limit once a day", () => {
        const worked = run(begin, start, 61 * MINUTE);
        expect(due(worked, 0, 60 * MINUTE)).toBe("limit");
        expect(due(passLimit(worked), 0, 60 * MINUTE)).toBeNull();
        const tomorrow = tick(passLimit(worked), start + 24 * 60 * MINUTE, start + 24 * 60 * MINUTE);
        expect(tomorrow.today).toBeLessThanOrEqual(MINUTE / 2);
        expect(due(run(tomorrow, start + 24 * 60 * MINUTE, 61 * MINUTE), 0, 60 * MINUTE)).toBe("limit");
    });
});
