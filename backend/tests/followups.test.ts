import { blockLength, findReport, follow, hear, isProtection, LASTS, settle, Watch } from "../../extensions/follow-ups/watch";

const now = Date.UTC(2026, 11, 24, 12);
const done = (watches: Watch[], action: string, extra = {}) => follow(watches, { action, wikiID: "enwiki", user: "Bad user", pageTitle: "Some page", ...extra }, now);

describe("follow-ups", () => {
    it("watches the user after a revert, but not after a good faith one", () => {
        expect(done([], "rollback")).toMatchObject([{ kind: "user", name: "Bad user", waiting: ["reported", "blocked"] }]);
        expect(done([], "undo", { goodFaith: true })).toEqual([]);
        expect(done([], "thank")).toEqual([]);
    });

    it("skips what you did yourself", () => {
        expect(done(done([], "rollback"), "report")).toMatchObject([{ waiting: ["blocked"] }]);
        expect(done(done([], "rollback"), "block")).toMatchObject([{ waiting: [] }]);
        expect(done([], "block")).toEqual([]);
    });

    it("watches a page you asked to protect", () => {
        expect(done([], "requestProtection")).toMatchObject([{ kind: "page", name: "Some page", waiting: ["protected"] }]);
    });

    it("tells each thing once, and nothing more about a blocked user", () => {
        const blocked = { kind: "user" as const, wikiID: "enwiki", name: "Bad user", event: "blocked" as const };
        const first = settle(done([], "rollback"), [blocked, { ...blocked, event: "reported" }]);
        expect(first.fresh).toEqual([blocked]);
        expect(settle(done(first.watches, "rollback"), [blocked]).fresh).toEqual([]);
    });

    it("forgets after a day", () => {
        expect(follow(done([], "rollback"), { action: "thank", wikiID: "enwiki" }, now + LASTS)).toEqual([]);
    });

    it("finds reports on the noticeboards", () => {
        expect(!!findReport("*{{vandal|1=Bad user}} – vandalism", "Bad user")).toBe(true);
        expect(!!findReport("* {{IPvandal|192.0.2.1}}", "192.0.2.1")).toBe(true);
        expect(!!findReport("== [[User:Bad_user]] reported by [[User:Me]] ==", "Bad user")).toBe(true);
        expect(!!findReport("<!-- {{vandal|Bad user}} -->", "Bad user")).toBe(false);
        expect(!!findReport("*{{vandal|Bad user 2}}", "Bad user")).toBe(false);
    });

    it("counts only new protections", () => {
        const at = (type: string, action: string, offset: number) => isProtection({ type, action, timestamp: new Date(now + offset).toISOString() }, now);
        expect(at("protect", "protect", 1000)).toBe(true);
        expect(at("stable", "config", 1000)).toBe(true);
        expect(at("protect", "unprotect", 1000)).toBe(false);
        expect(at("protect", "protect", -LASTS)).toBe(false);
    });

    it("reads blocks, protections and noticeboard edits off the stream", () => {
        const watches = done(done(done([], "rollback"), "requestProtection"), "rollback", { user: "192.0.2.1" });
        const log = (log_type: string, log_action: string, title: string) => hear(watches, { wiki: "enwiki", type: "log", log_type, log_action, title, timestamp: now / 1000 });
        expect(log("block", "block", "User:Bad user").news).toMatchObject([{ name: "Bad user", event: "blocked" }]);
        expect(log("block", "unblock", "User:Bad user").news).toEqual([]);
        expect(log("protect", "protect", "Some page").news).toMatchObject([{ name: "Some page", event: "protected" }]);
        expect(log("block", "block", "User:192.0.2.0/24").look).toMatchObject([{ name: "192.0.2.1" }]);
        const edit = hear(watches, { wiki: "enwiki", type: "edit", title: "Wikipedia:Usernames for administrator attention", timestamp: now / 1000 });
        expect(edit.look.map(w => w.name)).toEqual(["Bad user", "192.0.2.1"]);
    });

    it("says who did it and for how long", () => {
        expect(findReport("*{{vandal|1=Bad user}} – On [[User:Other]]: vandalism. [[User:Rep|R]] ([[User talk:Rep|talk]]) 12:00, 24 December 2026 (UTC)", "Bad user")).toEqual({ by: "Rep" });
        expect(findReport("== [[User:Bad user]] reported by [[User:Rep]] (Result: ) ==", "Bad user")).toEqual({ by: "Rep" });
        expect(findReport("*{{vandal|Bad user}} unsigned", "Bad user")).toEqual({ by: undefined });
        const change = { wiki: "enwiki", type: "log", log_type: "block", log_action: "block", title: "User:Bad user", user: "Admin", log_params: { duration: "31 hours" }, timestamp: now / 1000 };
        expect(hear(done([], "rollback"), change).news).toMatchObject([{ by: "Admin", duration: "31 hours" }]);
        const after = (hours: number) => blockLength(new Date(now + hours * 3600000).toISOString(), now);
        expect([after(31), after(72), after(168), after(31 * 24), after(365 * 24)]).toEqual(["31 hours", "3 days", "1 week", "1 month", "1 year"]);
        expect(blockLength("infinity", now)).toBe("infinite");
    });
});
