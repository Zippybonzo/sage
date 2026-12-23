import { i18n, service, track } from "@sage/frontend";
import { parseWarnings, recentWarnings, UserWarning } from "../../../common/src/wiki/warnings";

export interface Revision {
    revid: number;
    parentid: number;
    user?: string;
    timestamp: string;
    size: number;
    comment?: string;
    tags: string[];
    title: string;
}

export interface UserInfo {
    editcount?: number;
    registration?: string | null;
    groups: string[];
    blockedby?: string;
    blockreason?: string;
}

const KEEP = 30000;
const cache = new Map<string, { time: number, value: Promise<any> }>();

function cached<T>(key: string, job: { kind: string, of: string | number }, load: () => Promise<T>): Promise<T> {
    const found = cache.get(key);
    if (found && Date.now() - found.time < KEEP) return found.value;
    const value = track(i18n.t(`page-viewer:jobs.${job.kind}`, { of: job.of }), load);
    cache.set(key, { time: Date.now(), value });
    value.catch(() => cache.delete(key));
    if (cache.size > 200) cache.delete(cache.keys().next().value);
    return value;
}

const query = (wikiID: string, params: Record<string, string>) => service("wikis").query(wikiID, { action: "query", ...params });

export const getRevision = (wikiID: string, revisionID: number): Promise<Revision> => cached(`rev:${wikiID}:${revisionID}`, { kind: "edit", of: revisionID }, async () => {
    const { query: q } = await query(wikiID, { prop: "revisions", rvprop: "ids|timestamp|user|comment|size|tags", revids: String(revisionID) });
    const page = q.pages?.[0];
    if (!page?.revisions) return null;
    return { ...page.revisions[0], title: page.title };
});

export const getPage = (wikiID: string, pageTitle: string) => cached(`page:${wikiID}:${pageTitle}`, { kind: "page", of: pageTitle }, async () => {
    const { query: q } = await query(wikiID, {
        prop: "info|revisions", inprop: "protection|watchers", rvprop: "ids|timestamp|user|size", titles: pageTitle,
    });
    return q.pages[0] as {
        missing?: boolean, special?: boolean, length?: number, watchers?: number, lastrevid?: number,
        protection?: { type: string, level: string, expiry: string }[], revisions?: Revision[],
    };
});

export const getUser = (wikiID: string, user: string): Promise<UserInfo> => cached(`user:${wikiID}:${user}`, { kind: "user", of: user }, async () => {
    const { query: q } = await query(wikiID, { list: "users", ususers: user, usprop: "editcount|groups|registration|blockinfo" });
    return { groups: [], ...q.users[0] };
});

export const getWarnings = (wikiID: string, user: string): Promise<UserWarning[]> => cached(`warn:${wikiID}:${user}`, { kind: "warnings", of: user }, async () => {
    const { query: q } = await query(wikiID, { prop: "revisions", rvprop: "content", rvslots: "main", titles: `User talk:${user}` });
    return recentWarnings(parseWarnings(q.pages[0].revisions?.[0]?.slots?.main?.content ?? ""));
});
