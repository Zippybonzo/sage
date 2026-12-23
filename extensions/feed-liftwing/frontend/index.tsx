import { api, ExtensionContext, i18n, track } from "@sage/frontend";
import { MAX_SCORES } from "../shared";

type Score = number | null | undefined;

const WAIT = 2000;
const waiting = new Map<string, ((score: Score) => void)[]>();
let timer: ReturnType<typeof setTimeout> | null = null;

async function flush(): Promise<void> {
    const batch = [...waiting].slice(0, MAX_SCORES);
    batch.forEach(([edit]) => waiting.delete(edit));
    timer = waiting.size > 0 ? setTimeout(flush, WAIT) : null;
    let scores: Record<string, Score> = {};
    try {
        ({ scores } = await track(i18n.t("feed-liftwing:job", { count: batch.length }), () =>
            api("feed-liftwing").get<{ scores: Record<string, Score> }>("scores", { edits: batch.map(([edit]) => edit).join("|") })));
    } catch (e) {
        console.warn("Could not get scores", e);
    }
    batch.forEach(([edit, done]) => done.forEach(resolve => resolve(scores[edit])));
}

export function activate(ctx: ExtensionContext): void {
    ctx.contribute("feed.enricher", {
        id: "liftwing",
        permission: "feeds.scores",
        provides: "risk",
        async enrich(edit) {
            if (!edit.revisionID) return { revertRisk: null };
            if (waiting.size > 150) throw new Error(i18n.t("feed-liftwing:errors.tooManyEditsScore"));
            const key = `${edit.wikiId}:${edit.revisionID}`;
            const revertRisk = await new Promise<Score>(resolve => {
                waiting.set(key, [...waiting.get(key) ?? [], resolve]);
                timer ??= setTimeout(flush, WAIT);
            });
            if (revertRisk === undefined) throw new Error(i18n.t("feed-liftwing:errors.couldNotGetScore"));
            return { revertRisk };
        },
    });
}
