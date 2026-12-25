import { ExtensionContext, FeedEdit, FeedFilters, FeedSource, i18n, replay, service, VisibilityChange } from "@sage/frontend";
import { eachOf } from "../../../common/src/eachOf";

const STREAM = "https://stream.wikimedia.org/v2/stream/";
const EDITS = "recentchange";
const VISIBILITY = "mediawiki.revision-visibility-change";
const DELETED = "mediawiki.page-delete";

const ASK_UP_TO = 50;
const PARALLEL = 8;
const WANTED = 200;
const MANY = 300;
const LINGER = 5000;
const BATCH = 100;

interface Listener {
    wikis: Set<string>;
    onEdit: (edit: FeedEdit) => void;
    onError: (message: string) => void;
    onVisibility?: (change: VisibilityChange) => void;
}

const wikiOf = (data: string): string => /"(?:wiki|database)":"([^"]+)"/.exec(data)?.[1] ?? "";

function visibilityOf(event: any): VisibilityChange | null {
    const stream = event.meta?.stream;
    if (stream === DELETED) return { wikiID: event.database, pageTitle: event.page_title.replace(/_/g, " "), hidden: true };
    if (stream !== VISIBILITY) return null;
    const { text, user, comment } = event.visibility;
    return { wikiID: event.database, revisionID: event.rev_id, hidden: !(text && user && comment) };
}

const isEdit = (change: any): boolean => change.type === "edit" || change.type === "new";

const toEdit = (change: any): FeedEdit => ({
    id: `${change.wiki}:${change.revision.new}`,
    wikiId: change.wiki,
    revisionID: change.revision.new,
    pageTitle: change.title,
    namespace: change.namespace,
    user: change.user,
    summary: change.comment,
    minor: change.minor,
    bot: change.bot,
    isNewPage: change.type === "new",
    timestamp: new Date(change.timestamp * 1000),
    diff: (change.length?.new ?? 0) - (change.length?.old ?? 0),
});

const listeners = new Set<Listener>();
let stream: EventSource | null = null;
let closing: ReturnType<typeof setTimeout>;

function open(): void {
    stream = new EventSource(`${STREAM}${EDITS},${VISIBILITY},${DELETED}`);
    stream.onmessage = event => {
        const wiki = wikiOf(event.data);
        const wanting = [...listeners].filter(l => l.wikis.has(wiki));
        if (wanting.length === 0) return;
        const change = JSON.parse(event.data);
        const visibility = visibilityOf(change);
        if (visibility) return wanting.forEach(l => l.onVisibility?.(visibility));
        if (!isEdit(change)) return;
        const edit = toEdit(change);
        wanting.forEach(l => l.onEdit({ ...edit }));
    };
    stream.onopen = () => listeners.forEach(l => l.onError(""));
    stream.onerror = () => {
        if (stream?.readyState === EventSource.CLOSED)
            listeners.forEach(l => l.onError(i18n.t("feed-recentchanges:disconnected")));
    };
}

async function recentOn(wikiID: string, filters: FeedFilters, limit: number): Promise<FeedEdit[]> {
    const { query } = await service("wikis").query(wikiID, {
        action: "query", list: "recentchanges", rclimit: String(limit), rcprop: "title|ids|sizes|flags|user|comment|timestamp|sha1",
        rctype: filters.pages === "new" ? "new" : filters.pages === "existing" ? "edit" : "edit|new",
        ...(filters.namespaces.length > 0 && { rcnamespace: filters.namespaces.join("|") }),
        ...(!filters.bots && { rcshow: "!bot" }),
    });
    return query.recentchanges.filter((c: any) => c.user && !c.userhidden && !c.commenthidden && !c.sha1hidden && !c.suppressed).map((c: any): FeedEdit => ({
        id: `${wikiID}:${c.revid}`, wikiId: wikiID, revisionID: c.revid, pageTitle: c.title, namespace: c.ns, user: c.user,
        summary: c.comment ?? "", minor: c.minor, bot: c.bot, isNewPage: c.type === "new", timestamp: new Date(c.timestamp), diff: c.newlen - c.oldlen,
    }));
}

async function replayed(wikis: Set<string>, onFound: (edits: FeedEdit[]) => boolean): Promise<void> {
    const batch: FeedEdit[] = [];
    const flush = () => onFound(batch.splice(0));
    await replay(STREAM + EDITS, wikis.size >= MANY ? 15 : 45, data => {
        if (!wikis.has(wikiOf(data))) return true;
        const change = JSON.parse(data);
        if (isEdit(change)) batch.push(toEdit(change));
        return batch.length < BATCH || flush();
    });
    flush();
}

const source: FeedSource = {
    id: "recentchanges",
    label: () => i18n.t("feed-recentchanges:name"),
    recent(wikis, filters, onFound) {
        if (wikis.length > ASK_UP_TO) return replayed(new Set(wikis), onFound);
        const limit = Math.min(50, Math.max(10, Math.ceil(WANTED / wikis.length)));
        return eachOf(wikis, PARALLEL, wiki => recentOn(wiki, filters, limit), onFound);
    },
    subscribe(wikis, onEdit, onError, onVisibility) {
        const listener = { wikis: new Set(wikis), onEdit, onError, onVisibility };
        listeners.add(listener);
        clearTimeout(closing);
        if (!stream || stream.readyState === EventSource.CLOSED) open();
        return () => {
            listeners.delete(listener);
            clearTimeout(closing);
            closing = setTimeout(() => {
                if (listeners.size > 0) return;
                stream?.close();
                stream = null;
            }, LINGER);
        };
    },
};

export function activate(ctx: ExtensionContext): void {
    ctx.contribute("feed.source", source);
}
