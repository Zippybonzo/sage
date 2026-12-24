import { OPERATIONS } from "../../extensions/actions/backend/operations";
import { ActionID, ACTIONS, WikiActionInfo } from "../../extensions/actions/shared";
import { WARNINGS, warningWikitext } from "../../extensions/actions/enwiki/warnings";
import { BLOCK_REASONS, blockNotice } from "../../extensions/actions/enwiki/blocks";
import { CRITERIA, isComplete, speedyTag } from "../../extensions/actions/enwiki/deletion";

// A wiki that remembers what it was asked to save
async function run(action: ActionID, input: Record<string, any>, pages: Record<string, any> = {}, other: Record<string, any> = {}): Promise<Record<string, string>[]> {
    const posts: Record<string, string>[] = [];
    await OPERATIONS[action]({
        get: async params => {
            if (params.action === "parse") return other.parse ?? {};
            if (params.revids) return other.revisions ?? {};
            if (params.meta) return other[params.meta] ?? {};
            if (params.titles.startsWith("User talk:") && other.redirects) return { query: { redirects: [{}], pages: [other.redirects] } };
            return { query: { logevents: other.logevents ?? [], pages: params.titles.split("|").map(title => {
                const page = pages[title];
                if (!page) return { title, missing: true };
                return { title, ns: 0, contentmodel: "wikitext", ...page, revisions: page.revisions ?? [{ revid: 5, timestamp: "2026-01-01T00:00:00Z", slots: { main: page.hidden ? { texthidden: true } : { content: page.content ?? "" } } }] };
            }) } };
        },
        post: async params => { posts.push(params); return {}; },
    }, { wikiID: "enwiki", options: {}, ...input } as any);
    return posts;
}

const balanced = (text: string) => (text.match(/\{\{/g) ?? []).length === (text.match(/\}\}/g) ?? []).length;

describe("English Wikipedia actions", () => {
    it("leaves an offensive name out of the summary, and never lets a long one cut it off", async () => {
        const summary = async (options: object, user = "Rude") => (await run("rollback", { user, pageTitle: "Page", options }))[0].summary;
        expect(await summary({ reason: "x" })).toContain("Rude");
        expect(await summary({ reason: "x", hideName: true })).not.toContain("Rude");
        const long = await summary({ reason: "y".repeat(400) }, "N".repeat(85));
        expect(long.length).toBeLessThanOrEqual(500);
        expect(long).toMatch(/\|Sage\]\]\)$/);
    });

    it("asks for a CheckUser only when told to", async () => {
        const report = async (checkuser?: boolean) => (await run("reportSockpuppets", { user: "Main", options: { accounts: ["Other"], reason: "Same edits", checkuser } }))[0].appendtext;
        expect(await report(true)).toContain("|checkuser=yes\n|evidence=");
        expect(await report()).not.toContain("checkuser");
    });

    it("watches what you revert or warn only as you chose", async () => {
        const sent = async (action: ActionID, watchlist?: string) =>
            (await run(action, { user: "New", pageTitle: "Page", options: { type: "vandalism", level: "1", watchlist } }))[0].watchlist;
        for (const action of ["rollback", "warn"] as const) {
            expect(await sent(action, "watch")).toBe("watch");
            expect(await sent(action, "nochange")).toBe("nochange");
            expect(await sent(action, "preferences")).toBeUndefined();
            expect(await sent(action, "unwatch")).toBeUndefined();
        }
    });

    it("says a good faith revert was one", async () => {
        const [rollback] = await run("rollback", { user: "New", pageTitle: "Page", options: { goodFaith: true } });
        expect(rollback.summary).toContain("Reverted [[WP:AGF|good faith]] edits by [[Special:Contributions/New|New]]");
    });

    it("keeps templates and lines in sockpuppet evidence, but nothing that breaks out of the report", async () => {
        const report = (reason: string) => run("reportSockpuppets", { user: "Main", options: { accounts: ["Other"], reason } });
        const evidence = "* {{diff|Page|2|1|[[A|b]]}}\n* Same words ~~~~";
        expect((await report(evidence))[0].appendtext).toContain("|evidence=* {{diff|Page|2|1|[[A|b]]}}\n* Same words.\n}}");
        for (const bad of ["x}}", "{{x", "a|checkuser=yes", "<!-- x", "[[x"]) await expect(report(bad)).rejects.toThrow("badEvidence");
    });

    it("never blocks an IP address indefinitely", async () => {
        const block = (user: string) => run("block", { user, options: { reason: "x", expiry: "infinite" } });
        await expect(block("192.0.2.1")).rejects.toThrow("addressIndefinite");
        expect(await block("Vandal")).toHaveLength(1);
    });

    it("lets a page proposed for deletion be tagged for speedy deletion, and keeps the proposal", async () => {
        const [tagged] = await run("tagSpeedy", { pageTitle: "Page", options: { criterion: "vandalism", fields: {} } }, { Page: { content: "{{Proposed deletion/dated|x}}\nText" } });
        expect(tagged.text).toContain("{{Proposed deletion/dated|x}}");
    });

    it("does not propose a page that was discussed or restored before", async () => {
        const input = { pageTitle: "Page", options: { kind: "prod", reason: "Not notable" } };
        await expect(run("tagProposed", input, { Page: { content: "Text" }, "Wikipedia:Articles for deletion/Page": { content: "Keep" } })).rejects.toThrow("pageWasProposedDiscussed");
        await expect(run("tagProposed", input, { Page: { content: "Text" } }, { logevents: [{ logid: 1 }] })).rejects.toThrow("pageWasProposedDiscussed");
    });

    it("writes every warning, block notice and deletion tag as complete templates", () => {
        for (const w of WARNINGS) for (const level of w.levels) {
            const text = warningWikitext(w, level, "Some page", "Details");
            expect(text).toMatch(/^\{\{subst:/);
            expect(balanced(text)).toBe(true);
        }
        for (const reason of BLOCK_REASONS) {
            const text = blockNotice(reason, { kind: "account", expiry: "31 hours", page: "Some page", details: "", disabletalk: false, hardblock: false, noemail: false, nocreate: true, pages: ["A"], namespaces: [] });
            if (text !== null) expect(balanced(text) && /^(== |\{\{)/.test(text)).toBe(true);
        }
        for (const c of CRITERIA) {
            const values = Object.fromEntries((c.fields ?? []).map(f => [f.id, "yes"]));
            expect(isComplete(c, values)).toBe(true);
            expect(balanced(speedyTag(c, values, false, "2026-01-01T00:00:00Z"))).toBe(true);
        }
    });

    it("puts a warning under the month's heading, once", async () => {
        const [fresh] = await run("warn", { user: "Someone", pageTitle: "Page", options: { type: "vandalism", level: "1" } });
        expect(fresh.title).toBe("User talk:Someone");
        expect(fresh.appendtext).toMatch(/^\n\n== \w+ \d{4} ==\n\n\{\{subst:uw-vandalism1\|1=Page/);
        const now = new Date();
        const line = `${now.toLocaleString("en-GB", { month: "long", timeZone: "UTC" })} ${now.getUTCFullYear()}`;
        const [again] = await run("warn", { user: "Someone", pageTitle: "Page", options: { type: "vandalism", level: "2" } }, {}, { parse: { parse: { sections: [{ line, level: "2", index: "4" }] } } });
        expect(again.section).toBe("4");
        expect(again.appendtext).not.toContain("==");
    });

    it("undoes all of someone's newest edits in a row, but never anyone else's", async () => {
        const undo = async (revisionID: number, ...users: string[]) => {
            const revisions = users.map((user, n) => ({ revid: 9 - n, user })); // Newest first
            const [{ undo, undoafter, summary }] = await run("undo", { user: "Bad", pageTitle: "Page", revisionID }, { Page: { revisions } });
            return [undo, undoafter, summary.split(" by ")[0]];
        };
        const one = (id: string): (string | undefined)[] => [id, undefined, `Undid revision ${id}`];
        expect(await undo(9, "Bad", "Bad", "Bad", "Good", "Bad")).toEqual(["9", "6", "Undid 3 edits"]);
        expect(await undo(8, "Bad", "Bad", "Bad", "Good")).toEqual(["9", "6", "Undid 3 edits"]); // Whichever of them is open
        expect(await undo(9, "Bad", "Good")).toEqual(one("9"));
        expect(await undo(8, "Good", "Bad", "Bad", "Good")).toEqual(one("8")); // Someone has edited since
        expect(await undo(6, "Bad", "Bad", "Good", "Bad")).toEqual(one("6")); // Not one of the newest
        expect(await undo(9, "Bad", "Bad")).toEqual(one("9")); // Nothing earlier to go back to
    });

    it("does not report the same user twice, on either list", async () => {
        const board = "Wikipedia:Administrator intervention against vandalism";
        const input = { user: "Bad editor", options: { kind: "final" } };
        const [report] = await run("report", input, { [board]: { content: "" }, [`${board}/TB2`]: { content: "" } });
        expect(report.appendtext).toContain("{{vandal|1=Bad editor}}");
        for (const page of [board, `${board}/TB2`]) await expect(run("report", input, { [page]: { content: "* {{vandal|Bad_editor}} x" } })).rejects.toThrow("alreadyListed");
    });

    it("reports one reason, or just a comment to AIV", async () => {
        const text = async (action: ActionID, options: object) => (await run(action, { user: "Bad", options }))[0].appendtext;
        expect(await text("report", { kind: "vandalonly" })).toContain("Actions evidently indicate a vandalism-only account. ~~~~");
        expect(await text("report", { reason: "See the filter log" })).toContain("&ndash; See the filter log. ~~~~");
        await expect(text("report", {})).rejects.toThrow("giveReason");
        await expect(text("report", { kind: "constructor" })).rejects.toThrow("chooseFromOptions");
        expect(await text("reportUsername", { kind: "offensive" })).toContain("as an offensive username. ~~~~");
        await expect(text("reportUsername", { reason: "Bad name" })).rejects.toThrow("sayWhatWrongUsername");
    });

    it("only reports edits the user made on that page as reverts", async () => {
        const revisions = (user: string) => ({ revisions: { query: { pages: [{ title: "Page", revisions: [{ revid: 10, parentid: 9, timestamp: "2026-12-01T10:00:00Z", user, comment: "" }] }] } } });
        const input: Record<string, any> = { user: "Warrior", pageTitle: "Page", options: { reverts: [10], warnings: [], attempts: [], reason: "" } };
        const [report] = await run("reportEditWar", input, {}, revisions("Warrior"));
        expect(report.appendtext).toContain("Warrior");
        await expect(run("reportEditWar", input, {}, revisions("Someone else"))).rejects.toThrow("thoseEditsNotAll");
    });

    it("tags pages for speedy deletion below nothing, blanks attack pages, and never tags twice", async () => {
        const options = (criterion: string) => ({ pageTitle: "Page", options: { criterion, fields: {} } });
        const [tagged] = await run("tagSpeedy", options("vandalism"), { Page: { content: "Text" } });
        expect(tagged.text).toMatch(/^\{\{db-[^}]+\}\}\nText$/);
        expect(tagged.baserevid).toBe("5");
        const [attack] = await run("tagSpeedy", options("attack"), { Page: { content: "Rude" } });
        expect(attack.text).not.toContain("Rude");
        await expect(run("tagSpeedy", options("vandalism"), { Page: { content: "{{db-g11}} Text" } })).rejects.toThrow("pageAlreadyTaggedBeing");
        await expect(run("tagSpeedy", options("nouser"), { Page: { content: "Text" } })).rejects.toThrow("reasonDoesNotFit2");
    });

    it("proposes a page for deletion once", async () => {
        const input = { pageTitle: "Page", options: { kind: "prod", reason: "Not notable" } };
        const content = "{{Short description|A page}}\nText";
        const posts = await run("tagProposed", input, { Page: { content } });
        expect(posts[0].text).toMatch(/^\{\{Short description\|A page\}\}\n\{\{subst:prod\|.*Not notable.*\}\}\nText$/i);
        expect(posts[1].title).toBe("Talk:Page");
        await expect(run("tagProposed", input, { Page: { content }, "Talk:Page": { content: "{{Old prod|nom=X}}" } })).rejects.toThrow("pageWasProposedDiscussed");
        await expect(run("tagProposed", input, { Page: { content, redirect: true } })).rejects.toThrow("onlyArticlesAndFiles");
    });

    it("blocks and protects with what was chosen, and nothing less", async () => {
        const [block] = await run("block", { user: "192.0.2.1", options: { reason: "x", expiry: "31 hours", nocreate: true, hardblock: false } });
        expect(block).toMatchObject({ anononly: "1", nocreate: "1", allowusertalk: "1", expiry: "31 hours" });
        expect(block.autoblock).toBeUndefined();
        const [protect] = await run("protect", { pageTitle: "Page", options: { reason: "x", expiry: "1 week", edit: "autoconfirmed", move: "" } });
        expect(protect).toMatchObject({ protections: "edit=autoconfirmed|move=all", expiry: "1 week|infinite" });
        await expect(run("protect", { pageTitle: "Page", options: { reason: "x", expiry: "1 week", edit: "nobody" } })).rejects.toThrow("chooseProtectionLevel");
    });

    it("leaves protection that was not changed as it was", async () => {
        const protection = [{ type: "move", level: "sysop", expiry: "infinity", cascade: true }, { type: "edit", level: "sysop", expiry: "infinity", source: "Other" }];
        const [protect] = await run("protect", { pageTitle: "Page", options: { reason: "x", expiry: "3 days", edit: "autoconfirmed" } }, { Page: { protection } });
        expect(protect).toMatchObject({ protections: "edit=autoconfirmed|move=sysop", expiry: "3 days|infinity", cascade: "1" });
    });

    it("changes only its own protection tag, and never what a template shows elsewhere", async () => {
        const save = async (tag: string, content: string, ns = 10) => (await run("protectionTag", { pageTitle: "Page", options: { tag } }, { Page: { ns, content } }))[0].text;
        expect(await save("", "Box<noinclude>{{pp-template}}\n{{Documentation}}</noinclude>")).toBe("Box<noinclude>\n{{Documentation}}</noinclude>");
        expect(await save("", "<noinclude>{{pp-template|small=yes}}</noinclude>Box")).toBe("Box");
        expect(await save("pp-vandalism", "Box")).toBe("<noinclude>{{pp-vandalism|small=yes}}</noinclude>Box");
        expect(await save("pp-vandalism", "{{pp-move}}\n{{pp-semi-indef}}\nText", 0)).toBe("{{pp-vandalism|small=yes}}\n{{pp-move}}\nText");
    });

    it("reads pages made to be slow without freezing", async () => {
        const blank = " ".repeat(200000);
        const started = Date.now();
        for (const content of [`x${blank}x`, `{{pp-${blank}x`, `<noinclude>${blank}x`, `{{db-${blank}x`, `{{short description${blank}x`]) {
            await run("protectionTag", { pageTitle: "Page", options: { tag: "" } }, { Page: { content } });
            await run("tagSpeedy", { pageTitle: "Page", options: { criterion: "vandalism", fields: {} } }, { Page: { content } });
        }
        expect(Date.now() - started).toBeLessThan(2000);
    });

    it("follows a renamed user's talk page, but never to an article", async () => {
        const input = { user: "Old name", pageTitle: "Page", options: { type: "vandalism", level: "1" } };
        const [sent] = await run("warn", input, {}, { redirects: { title: "User talk:New name", ns: 3 } });
        expect(sent.title).toBe("User talk:New name");
        await expect(run("warn", input, {}, { redirects: { title: "Paris", ns: 0 } })).rejects.toThrow("talkRedirects");
    });

    it("never saves over a page it could not read", async () => {
        await expect(run("protectionTag", { pageTitle: "Page", options: { tag: "pp-vandalism" } }, { Page: { hidden: true } })).rejects.toThrow("pageNotRead");
        await expect(run("tagSpeedy", { pageTitle: "Page", options: { criterion: "vandalism", fields: {} } }, { Page: { hidden: true } })).rejects.toThrow("pageNotRead");
    });

    it("refuses text that would break out of a template", async () => {
        await expect(run("warn", { user: "Someone", pageTitle: "Page", options: { type: "vandalism", level: "1", details: "}} {{db-g3}}" } })).rejects.toThrow("additionalTextCannotContain");
        await expect(run("reportSockpuppets", { user: "A}}", options: { accounts: ["B"], reason: "x" } })).rejects.toThrow();
    });
});

describe("actions on other wikis", () => {
    const page = { Page: { revisions: [{ revid: 9, user: "Bad" }, { revid: 8, user: "Bad" }, { revid: 7, user: "Good" }] } };
    const local = { siteinfo: { query: { general: { lang: "de" } } }, allmessages: { query: { allmessages: [{ content: "Änderungen zurückgesetzt; " }] } } };

    it("uses the wiki's own words for reverts", async () => {
        const input = { wikiID: "dewiki", user: "Bad", pageTitle: "Page", revisionID: 9, options: { reason: "Unfug" } };
        for (const action of ["rollback", "undo"] as const)
            expect((await run(action, action === "undo" ? input : { ...input, revisionID: undefined }, page, local))[0].summary).toMatch(/^Änderungen zurückgesetzt: Unfug \(/);
    });

    it("leaves the summary to the wiki if its words cannot be read", async () => {
        const [undo] = await run("undo", { wikiID: "dewiki", user: "Bad", pageTitle: "Page", revisionID: 9 }, page);
        expect(undo.summary).toBeUndefined();
    });

    it("offers only what needs no local templates or pages", () => {
        const everywhere = Object.entries(ACTIONS).filter(([, a]: [string, WikiActionInfo]) => !a.wikis).map(([id]) => id).sort();
        expect(everywhere).toEqual(["block", "delete", "patrol", "protect", "rollback", "thank", "undo"]);
    });
});
