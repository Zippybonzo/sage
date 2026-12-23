import { cleanFilters, DEFAULT_FILTERS, FilterableEdit, matchesBasics, matchesRisk, matchesUser, withoutEditFilters } from "../../extensions/feeds/filters";
import { isUnregistered } from "../../common/src/wiki/users";
import { closestLevel, WARNINGS } from "../../extensions/actions/enwiki/warnings";
import { currentWarning, isAfter, nextLevel, parseWarnings } from "../../common/src/wiki/warnings";

const now = new Date("2026-12-22T12:00:00Z");
const warn = (name: string, stamp: string) => `Hello. [[User:A|A]] ([[User talk:A|talk]]) ${stamp} (UTC)<!-- Template:uw-${name} -->`;
const signedAfter = (name: string, stamp: string) => `Hello.<!-- Template:uw-${name} --> [[User:A|A]] ${stamp} (UTC)`;

describe("warnings", () => {
    it("finds the latest recent warning and suggests the next", () => {
        const page = [
            signedAfter("vandalism4", "10:00, 1 January 2026"),
            signedAfter("vandalism1", "10:00, 20 December 2026"),
            signedAfter("delete2", "10:00, 21 December 2026"),
        ].join("\n\n");
        const current = currentWarning(parseWarnings(page), now);
        expect(current).toMatchObject({ type: "delete", level: 2 });
        expect(nextLevel(current)).toBe(3);
    });

    it("never dates a warning from the next person's signature", () => {
        const page = `${warn("test1", "10:00, 21 December 2026")}\n\n${signedAfter("vandalism4im", "11:00, 21 December 2026")}`;
        expect(parseWarnings(page).map(w => [w.level, w.date?.getUTCHours()])).toEqual([[1, undefined], [4, 11]]);
    });

    it("treats 4im as final, but never suggests it", () => {
        const only = currentWarning(parseWarnings(signedAfter("spam4im", "10:00, 21 December 2026")), now);
        expect(only).toMatchObject({ level: 4, only: true });
        for (const w of WARNINGS) for (const suggested of [1, 2, 3, 4]) expect(closestLevel(w, suggested)).not.toBe("4im");
    });

    it("only counts an edit as after a warning when it surely was", () => {
        const final = { type: "vandalism", level: 4, date: new Date("2026-12-22T10:00:00Z") };
        expect(["09:59:59", "10:00:30", "10:01:00"].map(time => isAfter(new Date(`2026-12-22T${time}Z`), final))).toEqual([false, false, true]);
    });

    it("starts at level 1 and stops at 4", () => {
        expect(nextLevel(currentWarning(parseWarnings("Welcome!"), now))).toBe(1);
        expect(nextLevel({ type: "vandalism", level: 4, date: now })).toBe(4);
    });
});

describe("unregistered users", () => {
    it.each([["127.0.0.1", true], ["2603:3007:266F:2000:619F:B22F:47AA:131B", true], ["~2026-66316-71", true], ["Example", false], ["Re: hi", false]])(
        "%s: %s", (name, expected) => expect(isUnregistered(name)).toBe(expected));
});

describe("feed filters", () => {
    const edit = (changes: Partial<FilterableEdit> = {}): FilterableEdit =>
        ({ pageTitle: "Earth", summary: "fix typo", user: "Example", namespace: 0, diff: -20, ...changes });
    const f = (changes = {}) => ({ ...DEFAULT_FILTERS, ...changes });

    it("applies the basic filters", () => {
        expect(matchesBasics(edit(), f())).toBe(true);
        expect(matchesBasics(edit({ bot: true }), f())).toBe(false);
        expect(matchesBasics(edit({ namespace: 3 }), f({ namespaces: [0] }))).toBe(false);
        expect(matchesBasics(edit(), f({ users: "unregistered" }))).toBe(false);
        expect(matchesBasics(edit(), f({ pages: "new" }))).toBe(false);
        expect(matchesBasics(edit(), f({ minSize: 21 }))).toBe(false);
        expect(matchesBasics(edit(), f({ keywords: ["TYPO"] }))).toBe(true);
    });

    it("only lets through edits known to be risky", () => {
        expect(matchesRisk(edit({ revertRisk: 0.8 }), f({ minRisk: 80 }))).toBe(true);
        expect(matchesRisk(edit({ revertRisk: 0.79 }), f({ minRisk: 80 }))).toBe(false);
        expect(matchesRisk(edit({ revertRisk: null }), f({ minRisk: 80 }))).toBe(false);
        expect(matchesRisk(edit(), f({ minRisk: 80 }))).toBe(false);
        expect(matchesRisk(edit(), f())).toBe(true);
    });

    it("checks edit counts, including for temporary accounts", () => {
        const newcomers = f({ maxEditCount: 50 });
        expect(matchesUser(edit({ userEditCount: 50 }), newcomers)).toBe(true);
        expect(matchesUser(edit({ userEditCount: 51 }), newcomers)).toBe(false);
        expect(matchesUser(edit({ user: "~2026-62192-04", userEditCount: 326 }), newcomers)).toBe(false);
        expect(matchesUser(edit(), newcomers)).toBe(false); // Could not be looked up
        expect(matchesUser(edit({ user: "192.0.2.1" }), newcomers)).toBe(true);
    });

    it("treats accounts without a date as old", () => {
        const recent = f({ maxAccountDays: 5 });
        const now = Date.parse("2026-12-22T00:00:00Z");
        expect(matchesUser(edit({ userRegistration: "2026-12-20T00:00:00Z" }), recent, now)).toBe(true);
        expect(matchesUser(edit({ userRegistration: "2026-12-01T00:00:00Z" }), recent, now)).toBe(false);
        expect(matchesUser(edit({ userEditCount: 9000, userRegistration: null }), recent, now)).toBe(false);
    });

    it("hides trusted people and unmarked bots", () => {
        expect(matchesUser(edit({ userGroups: ["sysop"] }), f({ ignoreTrusted: true }))).toBe(false);
        expect(matchesUser(edit({ userGroups: ["bot"] }), f())).toBe(false);
        expect(matchesUser(edit({ userGroups: ["bot"] }), f({ bots: true }))).toBe(true);
    });

    it("matches hidden users however their name is typed", () => {
        expect(matchesBasics(edit({ user: "Some user" }), f({ ignoreUsers: ["some_user"] }))).toBe(false);
        expect(matchesBasics(edit({ user: "Some User" }), f({ ignoreUsers: ["Some user"] }))).toBe(true);
    });

    it("ignores edit filters for other kinds of feed", () => {
        const strict = withoutEditFilters(f({ minRisk: 80, minSize: 10, pages: "new", namespaces: [0] }));
        expect(matchesBasics(edit({ diff: 0 }), strict) && matchesRisk(edit(), strict)).toBe(true);
        expect(matchesBasics(edit({ namespace: 1 }), strict)).toBe(false);
    });

    it("cleans whatever it is given", () => {
        expect(cleanFilters(undefined)).toEqual(DEFAULT_FILTERS);
        expect(cleanFilters({ users: "x", minRisk: 500, keywords: ["a", "a", 1], namespaces: ["0", 2] }))
            .toMatchObject({ users: "all", minRisk: 100, keywords: ["a"], namespaces: [2] });
    });
});
