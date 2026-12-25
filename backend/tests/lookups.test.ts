import { batcher } from "../../extensions/page-viewer/batch";
import { findEdits, findPeople } from "../../extensions/page-viewer/lookups";

const talk = (title: string, level?: number) => ({
    title, ...(level === undefined ? { missing: true } : { revisions: [{ slots: { main: { content: `<!-- Template:uw-vandalism${level} --> ${signed()}` } } }] }),
});

function signed(): string {
    const now = new Date();
    const month = now.toLocaleString("en-GB", { month: "long", timeZone: "UTC" });
    return `00:00, ${now.getUTCDate()} ${month} ${now.getUTCFullYear()} (UTC)`;
}

describe("combined requests", () => {
    it("ask once for everything wanted at the same time", async () => {
        const asked: string[][] = [];
        const ask = batcher(async (group, keys) => {
            asked.push([group, ...keys]);
            return new Map(keys.filter(k => k !== "gone").map(k => [k, `${group}:${k}`]));
        }, 5, 2);
        expect(await Promise.all([ask("en", "1"), ask("en", "1"), ask("en", "gone"), ask("en", "3"), ask("de", "1")])).toEqual(["en:1", "en:1", undefined, "en:3", "de:1"]);
        expect(asked).toEqual([["en", "1", "gone"], ["en", "3"], ["de", "1"]]);
    });

    it("tell everyone who asked when they fail", async () => {
        const ask = batcher(() => Promise.reject(new Error("no")), 0, 10);
        const results = await Promise.allSettled([ask("en", "1"), ask("en", "2")]);
        expect(results.map(r => r.status)).toEqual(["rejected", "rejected"]);
    });
});

describe("finding edits", () => {
    it("keeps two edits to one page apart, and leaves out deleted ones", async () => {
        const found = await findEdits(async () => ({
            query: { badrevids: { 9: {} }, pages: [{ title: "Page", lastrevid: 2, revisions: [{ revid: 2, user: "B" }, { revid: 1, user: "A" }] }] },
        }), ["1", "2", "9"]);
        expect([...found.keys()].sort()).toEqual(["1", "2"]);
        expect(found.get("1")).toMatchObject({ revision: { title: "Page", user: "A" }, page: { lastrevid: 2, revisions: [{ revid: 1 }] } });
    });
});

describe("finding people", () => {
    it("matches each user to their own warnings, whatever the wiki calls talk pages", async () => {
        const found = await findPeople(async () => ({
            query: {
                normalized: [{ from: "User talk:A", to: "Benutzer Diskussion:A" }, { from: "User talk:B", to: "Benutzer Diskussion:B" }],
                pages: [talk("Benutzer Diskussion:B", 3), talk("Benutzer Diskussion:A")],
                users: [{ name: "B", editcount: 5 }, { name: "A", groups: ["sysop"] }],
            },
        }), ["A", "B"]);
        expect(found.get("A")).toMatchObject({ info: { groups: ["sysop"] }, warnings: [] });
        expect(found.get("B")).toMatchObject({ info: { editcount: 5, groups: [] }, warnings: [{ level: 3 }] });
    });

    it("asks again for a talk page that was cut off, instead of showing no warnings", async () => {
        const asked: string[] = [];
        const found = await findPeople(async ({ ususers }) => {
            asked.push(ususers);
            const alone = ususers === "B";
            return { query: { pages: [...(alone ? [] : [talk("User talk:A")]), alone ? talk("User talk:B", 4) : { title: "User talk:B" }], users: (alone ? ["B"] : ["A", "B"]).map(name => ({ name })) } };
        }, ["A", "B"]);
        expect(asked).toEqual(["A|B", "B"]);
        expect(found.get("B").warnings).toMatchObject([{ level: 4 }]);
    });
});
