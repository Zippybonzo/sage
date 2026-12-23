import { newestFirst, otherWikis, readNotifications } from "../../extensions/notifications/shared";
import { keepOrder, sortEdits } from "../../extensions/feeds/sort";

describe("wiki notifications", () => {
    const list: any[] = [
        { id: "7", type: "mention", timestamp: { utciso8601: "2026-12-01T00:00:00Z" }, read: "20261202000000", bundledIds: [6, 7], "*": { header: "<b>A</b>", body: "", links: { primary: { url: "https://en.wikipedia.org/wiki/A" }, secondary: [{ label: "x", url: "javascript:alert(1)" }, { label: "y", url: "https://en.wikipedia.org/" }] } } },
        { id: -1, type: "foreign", sources: { commonswiki: {}, dewiki: {} } },
        { id: 8, type: "thanks", timestamp: { utciso8601: "2026-12-03T00:00:00Z" }, "*": { header: "B", links: {}  } },
    ];
    it("reads what the wiki sends, without unsafe links", () => {
        const [a, b] = readNotifications("enwiki", list);
        expect(a).toMatchObject({ id: 7, ids: [7, 6], isRead: true, url: "https://en.wikipedia.org/wiki/A", links: [{ label: "y", url: "https://en.wikipedia.org/" }] });
        expect(b).toMatchObject({ isRead: false, url: "", links: [] });
        expect(newestFirst([a, b])[0].id).toBe(8);
        expect(otherWikis(list)).toEqual(["commonswiki", "dewiki"]);
    });
});

describe("feed order", () => {
    const edit = (id: string, minute: number, diff: number, revertRisk?: number) => ({ id, timestamp: new Date(2026, 0, 1, 0, minute), diff, revertRisk });
    const edits = [edit("a", 1, -500, 0.2), edit("b", 2, 30), edit("c", 3, 900, 0.9)];
    const ids = (list: { id: string }[]) => list.map(e => e.id).join("");
    it("sorts, with unscored edits last, and stays put when asked", () => {
        expect(ids(sortEdits(edits, "newest"))).toBe("cba");
        expect(ids(sortEdits(edits, "oldest"))).toBe("abc");
        expect(ids(sortEdits(edits, "risk"))).toBe("cab");
        expect(ids(sortEdits(edits, "size"))).toBe("cab");
        expect(ids(sortEdits(edits, "removed"))).toBe("abc");
        expect(ids(keepOrder(edits, ["b", "a"]))).toBe("bac");
    });
});
