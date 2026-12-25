import { parseWarnings, recentWarnings, UserWarning } from "../../common/src/wiki/warnings";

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

export interface PageInfo {
    missing?: boolean;
    special?: boolean;
    length?: number;
    watchers?: number;
    lastrevid?: number;
    protection?: { type: string, level: string, expiry: string }[];
    revisions?: Omit<Revision, "title">[];
}

export interface UserInfo {
    editcount?: number;
    registration?: string | null;
    groups: string[];
    blockedby?: string;
    blockreason?: string;
}

export interface Edit { revision: Revision, page: PageInfo }
export interface Person { info: UserInfo, warnings: UserWarning[] }

export type Query = (params: Record<string, string>) => Promise<any>;

export async function findEdits(query: Query, revisionIDs: string[]): Promise<Map<string, Edit>> {
    const { query: q } = await query({
        action: "query", prop: "info|revisions", inprop: "protection|watchers", rvprop: "ids|timestamp|user|comment|size|tags", revids: revisionIDs.join("|"),
    });
    const found = new Map<string, Edit>();
    for (const page of q.pages ?? [])
        for (const revision of page.revisions ?? [])
            found.set(String(revision.revid), { revision: { ...revision, title: page.title }, page: { ...page, revisions: [revision] } });
    return found;
}

export async function findPeople(query: Query, users: string[]): Promise<Map<string, Person>> {
    const { query: q } = await query({
        action: "query", list: "users", ususers: users.join("|"), usprop: "editcount|groups|registration|blockinfo",
        prop: "revisions", rvprop: "content", rvslots: "main", titles: users.map(user => `User talk:${user}`).join("|"),
    });
    const renamed = new Map<string, string>((q.normalized ?? []).map((n: { from: string, to: string }) => [n.from, n.to]));
    const found = new Map<string, Person>();
    const cutOff: string[] = [];
    for (const user of users) {
        const asked = `User talk:${user}`;
        const talk = users.length === 1 ? q.pages?.[0] : q.pages?.find((p: { title: string }) => p.title === (renamed.get(asked) ?? asked));
        const info = users.length === 1 ? q.users?.[0] : q.users?.find((u: { name: string }) => u.name === user);
        if (users.length > 1 && (!info || !talk || !(talk.missing || talk.invalid || talk.revisions))) cutOff.push(user);
        else found.set(user, { info: { groups: [], ...info }, warnings: recentWarnings(parseWarnings(talk?.revisions?.[0]?.slots?.main?.content ?? "")) });
    }
    const alone = await Promise.all(cutOff.map(user => findPeople(query, [user])));
    alone.forEach(one => one.forEach((person, user) => found.set(user, person)));
    return found;
}
