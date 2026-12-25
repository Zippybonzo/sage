import { eachOf } from "../../common/src/eachOf";

const wait = (time: number) => new Promise(resolve => setTimeout(resolve, time));

describe("asking many wikis", () => {
    it("hands over each answer as it comes, without asking too many at once", async () => {
        const found: number[] = [];
        let now = 0, most = 0;
        await eachOf([30, 5, 10, 1], 2, async time => {
            most = Math.max(most, ++now);
            await wait(time);
            now--;
            return time;
        }, time => found.push(time) > 0);
        expect(most).toBe(2);
        expect(found[0]).toBe(5);
        expect([...found].sort((a, b) => a - b)).toEqual([1, 5, 10, 30]);
    });

    it("stops asking when nobody wants the answers any more", async () => {
        const asked: number[] = [];
        await eachOf([1, 2, 3, 4, 5], 1, async n => { asked.push(n); return n; }, n => n < 2);
        expect(asked).toEqual([1, 2]);
    });

    it("only fails when every wiki fails", async () => {
        const found: number[] = [];
        const load = async (n: number) => { if (n < 3) throw new Error("down"); return n; };
        await eachOf([1, 2, 3], 2, load, n => found.push(n) > 0);
        expect(found).toEqual([3]);
        await expect(eachOf([1, 2], 2, load, () => true)).rejects.toThrow("down");
        await eachOf([], 2, load, () => true);
    });
});
