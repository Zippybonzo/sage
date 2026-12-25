import * as React from "react";
import { can, FeedEdit, findService, service, Subject } from "@sage/frontend";
import { Preloader, toPreload } from "../pace";
import { isPrecaching } from "./preferences";

const GAP = 1200;
const HOVER = 80;

export const subjectOf = (edit: FeedEdit): Subject => ({
    wikiID: edit.wikiId, pageTitle: edit.pageTitle, revisionID: edit.revisionID, user: edit.user, revertRisk: edit.revertRisk ?? undefined,
});

export const isReady = (edit: FeedEdit): boolean => Boolean(edit.open) || findService("pageViewer")?.isReady(subjectOf(edit)) === true;

async function prefetch(edits: FeedEdit[]): Promise<void> {
    const wanted = edits.filter(e => !isReady(e));
    if (wanted.length === 0 || !isPrecaching() || !can("pages.view") || service("wikis").isBusy()) return;
    new Set(wanted.map(e => e.wikiId)).forEach(service("wikis").prepare);
    await findService("pageViewer")?.prefetch(wanted.map(subjectOf));
}

export function usePrefetch(unseen: FeedEdit[]): void {
    const [preloader] = React.useState(() => new Preloader(prefetch, GAP));
    const next = toPreload(unseen, isReady);
    React.useEffect(() => preloader.want(next), [next.map(e => e.id).join()]);
    React.useEffect(() => () => preloader.stop(), []);
}

let hovering: ReturnType<typeof setTimeout>;

export const hoverPrefetch = (edit: FeedEdit) => ({
    onPointerEnter: () => {
        clearTimeout(hovering);
        hovering = setTimeout(() => prefetch([edit]), HOVER);
    },
    onPointerLeave: () => clearTimeout(hovering),
});
