import { axios, BackendContext, HttpError, WikiSupport } from "@sage/backend";
import { MAX_SCORES } from "../shared";

const MODEL = "https://api.wikimedia.org/service/lw/inference/v1/models/revertrisk-language-agnostic:predict";
const CACHE_SIZE = 5000;
const PARALLEL = 8;

export function activate(ctx: BackendContext): void {
    const cache = new Map<string, number | null>();
    const asking = new Map<string, Promise<number | null | undefined>>(); // Several people often watch the same edits
    const waiting: (() => void)[] = [];
    let running = 0;
    let pausedUntil = 0;

    async function ask(lang: string, revision: number, warn: (message: string) => void): Promise<number | null | undefined> {
        if (running >= PARALLEL) await new Promise<void>(resolve => waiting.push(resolve));
        else running++;
        try {
            if (Date.now() < pausedUntil) return undefined;
            const { data } = await axios.post(MODEL, { lang, rev_id: revision }, { timeout: 10000 });
            return data.output.probabilities.true;
        } catch (error: any) {
            if ([400, 422].includes(error.response?.status)) return null;
            if (error.response?.status === 429) pausedUntil = Date.now() + 60000;
            warn(`Lift Wing failed for ${lang}:${revision}: ${error.message}`);
            return undefined;
        } finally {
            if (waiting.length > 0) waiting.shift()();
            else running--;
        }
    }

    async function score(wikiID: string, revision: number, warn: (message: string) => void): Promise<number | null | undefined> {
        const lang = /^https:\/\/([a-z-]+)\.wikipedia\.org$/.exec(WikiSupport[wikiID].url)?.[1];
        if (!lang) return null;
        const key = `${lang}:${revision}`;
        if (cache.has(key)) return cache.get(key);
        if (!asking.has(key)) asking.set(key, ask(lang, revision, warn).finally(() => asking.delete(key)));
        const found = await asking.get(key);
        if (found !== undefined) cache.set(key, found);
        if (cache.size > CACHE_SIZE) cache.delete(cache.keys().next().value);
        return found;
    }

    ctx.route("get", "scores", "feeds.scores", async r => {
        const edits = [...new Set(String(r.query.edits ?? "").split("|"))];
        const wanted = edits.map(edit => {
            const [wikiID, id] = edit.split(":");
            const revision = Number(id);
            if (!Object.prototype.hasOwnProperty.call(WikiSupport, wikiID) || !Number.isSafeInteger(revision) || revision <= 0) throw new HttpError(400, "feed-liftwing:errors.badWikiRevision");
            return { edit, wikiID, revision };
        });
        if (wanted.length > MAX_SCORES) throw new HttpError(400, "feed-liftwing:errors.tooManyEditsScore");
        const scores = await Promise.all(wanted.map(async w => [w.edit, await score(w.wikiID, w.revision, message => r.log.warn(message))]));
        return { scores: Object.fromEntries(scores) };
    });
}
