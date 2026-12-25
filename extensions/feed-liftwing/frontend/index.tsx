import { api, ExtensionContext, i18n, track, wikiSupport } from "@sage/frontend";
import { MAX_SCORES } from "../shared";

type Score = number | null | undefined;

const WAIT = 400;
const PARALLEL = 3;
const waiting = new Map<string, ((score: Score) => void)[]>();
let timer: ReturnType<typeof setTimeout> | null = null;
let running = 0;

async function ask(): Promise<void> {
    const batch = [...waiting].slice(0, MAX_SCORES);
    batch.forEach(([edit]) => waiting.delete(edit));
    running++;
    let scores: Record<string, Score> = {};
    try {
        ({ scores } = await track(i18n.t("feed-liftwing:job", { count: batch.length }), () =>
            api("feed-liftwing").get<{ scores: Record<string, Score> }>("scores", { edits: batch.map(([edit]) => edit).join("|") })));
    } catch (e) {
        console.warn("Could not get scores", e);
    }
    running--;
    batch.forEach(([edit, done]) => done.forEach(resolve => resolve(scores[edit])));
    soon();
}

function soon(): void {
    while (waiting.size >= MAX_SCORES && running < PARALLEL) ask();
    if (waiting.size === 0 || running >= PARALLEL) return;
    timer ??= setTimeout(() => {
        timer = null;
        if (waiting.size > 0 && running < PARALLEL) ask();
    }, WAIT);
}

const hasScores = (wikiID: string): boolean => new RegExp("^https://[a-z-]+\\.wikipedia\\.org$").test(wikiSupport()[wikiID]?.url ?? "");

export function activate(ctx: ExtensionContext): void {
    ctx.contribute("feed.enricher", {
        id: "liftwing",
        permission: "feeds.scores",
        provides: "risk",
        async enrich(edit) {
            if (!edit.revisionID || !hasScores(edit.wikiId)) return { revertRisk: null };
            if (waiting.size > 150) throw new Error(i18n.t("feed-liftwing:errors.tooManyEditsScore"));
            const key = `${edit.wikiId}:${edit.revisionID}`;
            const revertRisk = await new Promise<Score>(resolve => {
                waiting.set(key, [...waiting.get(key) ?? [], resolve]);
                soon();
            });
            if (revertRisk === undefined) throw new Error(i18n.t("feed-liftwing:errors.couldNotGetScore"));
            return { revertRisk };
        },
    });
}
