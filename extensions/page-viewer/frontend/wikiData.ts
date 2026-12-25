import { i18n, service, Subject, track } from "@sage/frontend";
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

export interface Diff {
    isNew: boolean;
    body: string;
    change: number | null;
}

const BRIEFLY = 30 * 1000;
const LONG = 10 * 60 * 1000;
const MOST = 400;
const cache = new Map<string, { until: number, value: Promise<any>, ready?: any }>();

function cached<T>(key: string, keep: number, job: { kind: string, of: string | number }, load: () => Promise<T>): Promise<T> {
    const found = cache.get(key);
    if (found && Date.now() < found.until) return found.value;
    const entry: { until: number, value: Promise<T>, ready?: T } = {
        until: Date.now() + keep,
        value: track(i18n.t(`page-viewer:jobs.${job.kind}`, { of: job.of }), load),
    };
    cache.delete(key);
    cache.set(key, entry);
    entry.value.then(ready => { entry.ready = ready; }, () => { if (cache.get(key) === entry) cache.delete(key); });
    if (cache.size > MOST) cache.delete(cache.keys().next().value);
    return entry.value;
}

function peek<T>(key: string): T | undefined {
    const found = cache.get(key);
    return found && Date.now() < found.until ? found.ready : undefined;
}

const revisionKey = (wikiID: string, revisionID: number) => `rev:${wikiID}:${revisionID}`;
const diffKey = (wikiID: string, revisionID: number) => `diff:${wikiID}:${revisionID}`;

export const peekRevision = (wikiID: string, revisionID: number): Revision | undefined => peek(revisionKey(wikiID, revisionID));
export const peekDiff = (wikiID: string, revisionID: number): Diff | undefined => peek(diffKey(wikiID, revisionID));

export function forget(wikiID: string, revisionIDs: number[]): void {
    for (const id of revisionIDs) {
        cache.delete(revisionKey(wikiID, id));
        cache.delete(diffKey(wikiID, id));
    }
}

const query = (wikiID: string, params: Record<string, string>) => service("wikis").query(wikiID, { action: "query", ...params });

export const getRevision = (wikiID: string, revisionID: number): Promise<Revision> => cached(revisionKey(wikiID, revisionID), LONG, { kind: "edit", of: revisionID }, async () => {
    const { query: q } = await query(wikiID, { prop: "revisions", rvprop: "ids|timestamp|user|comment|size|tags", revids: String(revisionID) });
    const page = q.pages?.[0];
    if (!page?.revisions) return null;
    return { ...page.revisions[0], title: page.title };
});

async function textOf(wikiID: string, revisionID: number): Promise<string> {
    const { query: q } = await query(wikiID, { prop: "revisions", rvprop: "content", rvslots: "main", revids: String(revisionID) });
    return q.pages?.[0]?.revisions?.[0]?.slots?.main?.content ?? "";
}

export const getDiff = (wikiID: string, revisionID: number): Promise<Diff> => cached(diffKey(wikiID, revisionID), LONG, { kind: "diff", of: revisionID }, async () => {
    const { compare } = await service("wikis").query(wikiID, { action: "compare", fromrev: String(revisionID), torelative: "prev", prop: "diff|size|ids" });
    if (!compare.fromrevid) return { isNew: true, body: await textOf(wikiID, revisionID), change: compare.tosize ?? null };
    const change = compare.tosize == null || compare.fromsize == null ? null : compare.tosize - compare.fromsize;
    return { isNew: false, body: compare.body, change };
});

export const getPage = (wikiID: string, pageTitle: string) => cached(`page:${wikiID}:${pageTitle}`, BRIEFLY, { kind: "page", of: pageTitle }, async () => {
    const { query: q } = await query(wikiID, {
        prop: "info|revisions", inprop: "protection|watchers", rvprop: "ids|timestamp|user|size", titles: pageTitle,
    });
    return q.pages[0] as {
        missing?: boolean, special?: boolean, length?: number, watchers?: number, lastrevid?: number,
        protection?: { type: string, level: string, expiry: string }[], revisions?: Revision[],
    };
});

export const getUser = (wikiID: string, user: string): Promise<UserInfo> => cached(`user:${wikiID}:${user}`, BRIEFLY, { kind: "user", of: user }, async () => {
    const { query: q } = await query(wikiID, { list: "users", ususers: user, usprop: "editcount|groups|registration|blockinfo" });
    return { groups: [], ...q.users[0] };
});

export const getWarnings = (wikiID: string, user: string): Promise<UserWarning[]> => cached(`warn:${wikiID}:${user}`, BRIEFLY, { kind: "warnings", of: user }, async () => {
    const { query: q } = await query(wikiID, { prop: "revisions", rvprop: "content", rvslots: "main", titles: `User talk:${user}` });
    return recentWarnings(parseWarnings(q.pages[0].revisions?.[0]?.slots?.main?.content ?? ""));
});

export async function prefetch({ wikiID, revisionID, user, pageTitle }: Subject): Promise<void> {
    if (!revisionID) return;
    await Promise.allSettled([getDiff(wikiID, revisionID), getRevision(wikiID, revisionID)]);
    await Promise.allSettled([user && getUser(wikiID, user), user && getWarnings(wikiID, user), pageTitle && getPage(wikiID, pageTitle)]);
}
