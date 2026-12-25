import { i18n, service, Subject, track } from "@sage/frontend";
import { batcher } from "../batch";
import { Edit, findEdits, findPeople, PageInfo, Person, Revision } from "../lookups";

export interface Diff {
    isNew: boolean;
    body: string;
    change: number | null;
}

const BRIEFLY = 30 * 1000;
const LONG = 10 * 60 * 1000;
const MOST = 400;
const TOGETHER = 10;
const cache = new Map<string, { until: number, value: Promise<any>, ready?: any }>();

function cached<T>(key: string, keep: number, job: { kind: string, of: string | number } | null, load: () => Promise<T>): Promise<T> {
    const found = cache.get(key);
    if (found && Date.now() < found.until) return found.value;
    const entry: { until: number, value: Promise<T>, ready?: T } = {
        until: Date.now() + keep,
        value: job ? track(i18n.t(`page-viewer:jobs.${job.kind}`, { of: job.of }), load) : load(),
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
const editKey = (wikiID: string, revisionID: number) => `edit:${wikiID}:${revisionID}`;
const diffKey = (wikiID: string, revisionID: number) => `diff:${wikiID}:${revisionID}`;

export const peekRevision = (wikiID: string, revisionID: number): Revision | undefined => peek(revisionKey(wikiID, revisionID));
export const peekDiff = (wikiID: string, revisionID: number): Diff | undefined => peek(diffKey(wikiID, revisionID));

export function forget(wikiID: string, revisionIDs: number[]): void {
    for (const id of revisionIDs) {
        cache.delete(revisionKey(wikiID, id));
        cache.delete(editKey(wikiID, id));
        cache.delete(diffKey(wikiID, id));
    }
}

const query = (wikiID: string, params: Record<string, string>) => service("wikis").query(wikiID, { action: "query", ...params });

const askEdit = batcher((wikiID, ids) => track(i18n.t("page-viewer:jobs.edits", { count: ids.length, of: ids[0] }), () =>
    findEdits(params => service("wikis").query(wikiID, params), ids)), TOGETHER, 50);
const askPerson = batcher((wikiID, users) => track(i18n.t("page-viewer:jobs.users", { count: users.length, of: users[0] }), () =>
    findPeople(params => service("wikis").query(wikiID, params), users)), TOGETHER, 10);

const getEdit = (wikiID: string, revisionID: number): Promise<Edit | undefined> =>
    cached(editKey(wikiID, revisionID), BRIEFLY, null, () => askEdit(wikiID, String(revisionID)));

export const getRevision = (wikiID: string, revisionID: number): Promise<Revision | null> =>
    cached(revisionKey(wikiID, revisionID), LONG, null, async () => (await getEdit(wikiID, revisionID))?.revision ?? null);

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

const getLatest = (wikiID: string, pageTitle: string): Promise<PageInfo> => cached(`page:${wikiID}:${pageTitle}`, BRIEFLY, { kind: "page", of: pageTitle }, async () => {
    const { query: q } = await query(wikiID, {
        prop: "info|revisions", inprop: "protection|watchers", rvprop: "ids|timestamp|user|size", titles: pageTitle,
    });
    return q.pages[0];
});

export async function getPage(wikiID: string, pageTitle: string, revisionID?: number): Promise<PageInfo> {
    const page = revisionID && (await getEdit(wikiID, revisionID))?.page;
    return page && page.lastrevid === revisionID ? page : getLatest(wikiID, pageTitle);
}

export const getPerson = (wikiID: string, user: string): Promise<Person> =>
    cached(`person:${wikiID}:${user}`, BRIEFLY, null, () => askPerson(wikiID, user));

export async function prefetch(subjects: Subject[]): Promise<void> {
    await Promise.allSettled(subjects.filter(s => s.revisionID).flatMap(({ wikiID, revisionID, user, pageTitle }) => [
        getDiff(wikiID, revisionID), getRevision(wikiID, revisionID), user && getPerson(wikiID, user), pageTitle && getPage(wikiID, pageTitle, revisionID),
    ]));
}
