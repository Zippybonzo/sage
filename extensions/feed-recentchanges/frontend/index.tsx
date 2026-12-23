import { ExtensionContext, FeedEdit, FeedFilters, FeedSource, i18n, service, VisibilityChange } from "@sage/frontend";

const VISIBILITY = "mediawiki.revision-visibility-change"; // Includes suppression
const DELETED = "mediawiki.page-delete";
const URL = `https://stream.wikimedia.org/v2/stream/recentchange,${VISIBILITY},${DELETED}`;

interface Listener {
    wikis: string[];
    onEdit: (edit: FeedEdit) => void;
    onError: (message: string) => void;
    onVisibility?: (change: VisibilityChange) => void;
}

function visibilityOf(event: any): VisibilityChange | null {
    const stream = event.meta?.stream;
    if (stream === DELETED) return { wikiID: event.database, pageTitle: event.page_title.replace(/_/g, " "), hidden: true };
    if (stream !== VISIBILITY) return null;
    const { text, user, comment } = event.visibility;
    return { wikiID: event.database, revisionID: event.rev_id, hidden: !(text && user && comment) };
}

const listeners = new Set<Listener>();
let stream: EventSource | null = null;

function open(): void {
    stream = new EventSource(URL);
    stream.onmessage = event => {
        if (![...listeners].some(l => l.wikis.some(w => event.data.includes(`"${w}"`)))) return;
        const change = JSON.parse(event.data);
        const visibility = visibilityOf(change);
        if (visibility) {
            listeners.forEach(l => { if (l.wikis.includes(visibility.wikiID)) l.onVisibility?.(visibility); });
            return;
        }
        if (change.type !== "edit" && change.type !== "new") return;
        const wanting = [...listeners].filter(l => l.wikis.includes(change.wiki));
        if (wanting.length === 0) return;

        const edit: FeedEdit = {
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
        };
        wanting.forEach(l => l.onEdit({ ...edit }));
    };
    stream.onopen = () => listeners.forEach(l => l.onError(""));
    stream.onerror = () => {
        if (stream?.readyState === EventSource.CLOSED)
            listeners.forEach(l => l.onError(i18n.t("feed-recentchanges:disconnected")));
    };
}

async function recentOn(wikiID: string, filters: FeedFilters): Promise<FeedEdit[]> {
    const { query } = await service("wikis").query(wikiID, {
        action: "query", list: "recentchanges", rclimit: "50", rcprop: "title|ids|sizes|flags|user|comment|timestamp|sha1",
        rctype: filters.pages === "new" ? "new" : filters.pages === "existing" ? "edit" : "edit|new",
        ...(filters.namespaces.length > 0 && { rcnamespace: filters.namespaces.join("|") }),
        ...(!filters.bots && { rcshow: "!bot" }),
    });
    return query.recentchanges.filter((c: any) => c.user && !c.userhidden && !c.commenthidden && !c.sha1hidden && !c.suppressed).map((c: any): FeedEdit => ({
        id: `${wikiID}:${c.revid}`, wikiId: wikiID, revisionID: c.revid, pageTitle: c.title, namespace: c.ns, user: c.user,
        summary: c.comment ?? "", minor: c.minor, bot: c.bot, isNewPage: c.type === "new", timestamp: new Date(c.timestamp), diff: c.newlen - c.oldlen,
    }));
}

const source: FeedSource = {
    id: "recentchanges",
    label: () => i18n.t("feed-recentchanges:name"),
    recent: async (wikis, filters) => (await Promise.all(wikis.map(w => recentOn(w, filters)))).flat(),
    subscribe(wikis, onEdit, onError, onVisibility) {
        const listener = { wikis, onEdit, onError, onVisibility };
        listeners.add(listener);
        if (!stream || stream.readyState === EventSource.CLOSED) open();
        return () => {
            listeners.delete(listener);
            if (listeners.size === 0) {
                stream?.close();
                stream = null;
            }
        };
    },
};

export function activate(ctx: ExtensionContext): void {
    ctx.contribute("feed.source", source);
}
