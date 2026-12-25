import { lookAgainIn, pickNext, Preloader, releaseIn, toPreload } from "../../extensions/feeds/pace";

const pace = { fastest: 300, slowest: 1000 };

describe("showing new edits", () => {
    it("shows one at once in a quiet feed, and spaces out the ones that follow", () => {
        expect(releaseIn(1, 60000, pace)).toBe(0);
        expect(releaseIn(1, 400, pace)).toBeCloseTo(530);
        expect(releaseIn(50, 100, pace)).toBe(200);
        expect(releaseIn(200, 300, pace)).toBe(0);
    });

    it("never waits longer than it needs to before looking again", () => {
        expect([lookAgainIn(0), lookAgainIn(40), lookAgainIn(900)]).toEqual([100, 40, 100]);
    });
});

describe("loading edits ahead", () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it("keeps three edits ready near the top, and opens one of those first", () => {
        const ready = (...ids: number[]) => (id: number) => ids.includes(id);
        expect(toPreload([1, 2, 3, 4, 5, 6], ready())).toEqual([1, 2, 3]);
        expect(toPreload([1, 2, 3, 4, 5, 6], ready(3, 4))).toEqual([1]);
        expect(toPreload([1, 2, 3, 4, 5, 6], ready(3, 4, 5))).toEqual([]);
        expect(toPreload([1, 2, 3, 4, 5, 6], ready(6))).toEqual([1, 2, 3]);
        expect(pickNext([1, 2, 3, 4, 5, 6], ready(3, 4))).toBe(3);
        expect(pickNext([1, 2, 3, 4, 5, 6], ready(6))).toBe(1);
        expect(pickNext([], ready())).toBeUndefined();
    });

    it("starts at once, and keeps going while the feed keeps changing", async () => {
        const loaded: number[][] = [];
        const preloader = new Preloader<number>(items => { loaded.push(items); return Promise.resolve(); }, 1200);
        for (let n = 0; n < 12; n++) {
            preloader.want([n]);
            await jest.advanceTimersByTimeAsync(300);
        }
        expect(loaded).toEqual([[0], [3], [7], [11]]);
    });

    it("waits for a slow load, then loads only the newest edits", async () => {
        const loaded: number[][] = [];
        let finish: () => void;
        const preloader = new Preloader<number>(items => { loaded.push(items); return new Promise<void>(resolve => { finish = resolve; }); }, 1200);
        preloader.want([1]);
        await jest.advanceTimersByTimeAsync(0);
        preloader.want([2]);
        preloader.want([3]);
        await jest.advanceTimersByTimeAsync(5000);
        expect(loaded).toEqual([[1]]);
        finish();
        await jest.advanceTimersByTimeAsync(0);
        expect(loaded).toEqual([[1], [3]]);
    });

    it("carries on after a failure, and stops when the feed closes", async () => {
        let loads = 0;
        const preloader = new Preloader<number>(() => { loads++; return Promise.reject(new Error("no")); }, 1200);
        preloader.want([1]);
        await jest.advanceTimersByTimeAsync(0);
        preloader.want([2]);
        await jest.advanceTimersByTimeAsync(1200);
        expect(loads).toBe(2);
        preloader.want([3]);
        preloader.stop();
        await jest.advanceTimersByTimeAsync(5000);
        expect(loads).toBe(2);
    });
});
