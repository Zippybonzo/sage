import { OPERATIONS } from "../../extensions/actions/backend/operations";
import { wikiAPI } from "../../extensions/actions/backend/api";
import { TokenCache } from "../../extensions/wiki/backend/tokens";

const edits = (count: number, user: string, first = 1000) => Array.from({ length: count }, (_, n) => ({ revid: first - n, user }));

function fakeWiki(answer: (params: URLSearchParams, method: "get" | "post") => object) {
    const asked: { method: "get" | "post", params: URLSearchParams }[] = [];
    const reply = (method: "get" | "post", params: URLSearchParams) => {
        asked.push({ method, params });
        return Promise.resolve({ data: params.get("meta") === "tokens" ? { query: { tokens: { csrftoken: `t${asked.length}`, rollbacktoken: `t${asked.length}` } } } : answer(params, method) });
    };
    const client: any = {
        get: (url: string) => reply("get", new URLSearchParams(url.split("?")[1])),
        post: (_: string, body: string) => reply("post", new URLSearchParams(body)),
    };
    return { asked, client };
}

const access = (client: any, tokens: TokenCache, wikiID = "enwiki", onStep?: (step: string) => void) =>
    wikiAPI({ client, url: "https://wiki.example", userID: "1", wikiID, tokens, onStep });

describe("reverting quickly", () => {
    const rollback = { wikiID: "enwiki", user: "Bad", pageTitle: "Page", revisionID: 1000, options: {} };

    it("asks for a token once, not before every revert", async () => {
        const { asked, client } = fakeWiki(() => ({}));
        const tokens = new TokenCache();
        await OPERATIONS.rollback(access(client, tokens), rollback);
        await OPERATIONS.rollback(access(client, tokens), rollback);
        expect(asked.filter(a => a.params.get("meta") === "tokens")).toHaveLength(1);
        expect(asked.filter(a => a.method === "post").map(a => a.params.get("token"))).toEqual(["t2", "t2"]);
    });

    it("gets a new token when the wiki turns one down, but only tries again once", async () => {
        const tokens = new TokenCache();
        tokens.set("1", "enwiki", "rollback", Promise.resolve("old"));
        const good = fakeWiki((params, method) => method === "post" && params.get("token") === "old" ? { error: { code: "badtoken" } } : {});
        await OPERATIONS.rollback(access(good.client, tokens), rollback);
        expect(good.asked.filter(a => a.method === "post")).toHaveLength(2);

        const bad = fakeWiki((_, method) => method === "post" ? { error: { code: "badtoken", info: "No" } } : {});
        await expect(OPERATIONS.rollback(access(bad.client, new TokenCache()), rollback)).rejects.toThrow("refused");
        expect(bad.asked.filter(a => a.method === "post")).toHaveLength(2);
    });

    it("never sends an edit again if it may have been saved", async () => {
        let posts = 0;
        const { client } = fakeWiki(() => ({}));
        client.post = () => { posts++; return Promise.reject(new Error("timeout")); };
        await expect(OPERATIONS.rollback(access(client, new TokenCache()), rollback)).rejects.toThrow("mayBeSaved");
        expect(posts).toBe(1);
    });

    it("still refuses to roll back when someone else has edited since", async () => {
        const { asked, client } = fakeWiki(() => ({ query: { pages: [{ revisions: [...edits(1, "Good"), ...edits(1, "Bad", 999)] }] } }));
        await expect(OPERATIONS.rollback(access(client, new TokenCache()), rollback)).rejects.toThrow("editedSince");
        expect(asked.some(a => a.method === "post")).toBe(false);
    });

    it("reads the whole history only when the newest edits are all by one person", async () => {
        const undo = async (history: { revid: number, user: string }[]) => {
            const { asked, client } = fakeWiki(params => {
                const limit = params.get("rvlimit");
                return limit ? { query: { pages: [{ revisions: limit === "max" ? history : history.slice(0, Number(limit)) }] } } : {};
            });
            await OPERATIONS.undo(access(client, new TokenCache()), rollback);
            const post = asked.find(a => a.method === "post").params;
            return { limits: asked.map(a => a.params.get("rvlimit")).filter(Boolean), undoafter: post.get("undoafter") };
        };
        expect(await undo([...edits(2, "Bad"), ...edits(80, "Good", 998)])).toEqual({ limits: ["50"], undoafter: "998" });
        expect(await undo([...edits(60, "Bad"), ...edits(1, "Good", 940)])).toEqual({ limits: ["50", "max"], undoafter: "940" });
    });

    it("says when it is checking and when it is saving", async () => {
        const steps: string[] = [];
        const { client } = fakeWiki(() => ({}));
        await OPERATIONS.rollback(access(client, new TokenCache(), "enwiki", step => steps.push(step)), rollback);
        expect(steps).toEqual(["checking", "saving"]);
    });
});

describe("kept tokens", () => {
    it("are only kept for a while, and never when they could not be read", async () => {
        let now = 0, loads = 0;
        const tokens = new TokenCache(() => now);
        const load = () => Promise.resolve(`t${++loads}`);
        expect(await tokens.get("1", "enwiki", "csrf", load)).toBe("t1");
        expect(await tokens.get("1", "enwiki", "csrf", load)).toBe("t1");
        expect(await tokens.get("2", "enwiki", "csrf", load)).toBe("t2");
        now += 11 * 60 * 1000;
        expect(await tokens.get("1", "enwiki", "csrf", load)).toBe("t3");
        await expect(tokens.get("3", "enwiki", "csrf", () => Promise.reject(new Error("no")))).rejects.toThrow("no");
        expect(await tokens.get("3", "enwiki", "csrf", load)).toBe("t4");
    });
});
