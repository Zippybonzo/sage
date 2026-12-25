import * as React from "react";
import { can, FeedEdit, findService, service, Subject } from "@sage/frontend";
import { isPrecaching } from "./preferences";

const AHEAD = 3;
const SETTLED = 1200;
const HOVER = 80;

export const subjectOf = (edit: FeedEdit): Subject => ({
    wikiID: edit.wikiId, pageTitle: edit.pageTitle, revisionID: edit.revisionID, user: edit.user, revertRisk: edit.revertRisk ?? undefined,
});

async function prefetch(edit: FeedEdit): Promise<void> {
    if (!can("pages.view") || edit.open) return;
    service("wikis").prepare(edit.wikiId);
    await findService("pageViewer")?.prefetch(subjectOf(edit));
}

export function usePrefetch(unseen: FeedEdit[]): void {
    const next = unseen.slice(0, AHEAD);
    React.useEffect(() => {
        if (next.length === 0 || !isPrecaching()) return undefined;
        let stale = false;
        const timer = setTimeout(async () => {
            for (const edit of next) if (!stale) await prefetch(edit);
        }, SETTLED);
        return () => {
            stale = true;
            clearTimeout(timer);
        };
    }, [next.map(e => e.id).join()]);
}

let hovering: ReturnType<typeof setTimeout>;

export const hoverPrefetch = (edit: FeedEdit) => ({
    onPointerEnter: () => {
        clearTimeout(hovering);
        hovering = setTimeout(() => { if (isPrecaching()) prefetch(edit); }, HOVER);
    },
    onPointerLeave: () => clearTimeout(hovering),
});
