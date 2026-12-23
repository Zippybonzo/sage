import { earnedGroups, mayAskFrom } from "../../common/src/approval";

describe("approval requests", () => {
    const joined = new Date("2026-12-01T12:00:00Z");

    it("waits three days after joining", () => {
        expect(mayAskFrom(joined)).toEqual(new Date("2026-12-04T12:00:00Z"));
    });

    it("waits two weeks after being declined", () => {
        expect(mayAskFrom(joined, new Date("2026-12-10T12:00:00Z"))).toEqual(new Date("2026-12-24T12:00:00Z"));
        expect(mayAskFrom(joined, new Date("2026-11-01T12:00:00Z"))).toEqual(new Date("2026-12-04T12:00:00Z"));
    });

    it("leaves out groups everyone gets", () => {
        expect(earnedGroups(["*", "user", "autoconfirmed", "extendedconfirmed", "patroller"])).toEqual(["extendedconfirmed", "patroller"]);
    });
});
