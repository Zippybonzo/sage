import { FeedEnricher, i18n, service, track } from "@sage/frontend";
import { isIPAddress } from "../../../common/src/wiki/users";

interface Details {
    userEditCount: number | null;
    userRegistration: string | null;
    userGroups: string[] | null;
}

const NOTHING: Details = { userEditCount: null, userRegistration: null, userGroups: null };
const WAIT = 250;
const LONG_WAIT = 1500;
const FEW = 5;
const PARALLEL = 4;
const KEEP = 10 * 60 * 1000;
const known = new Map<string, { time: number, details: Promise<Details> }>();
const batches = new Map<string, Map<string, (details: Details) => void>>(); // By wiki, then user

async function flush(wikiID: string): Promise<void> {
    const batch = batches.get(wikiID);
    batches.delete(wikiID);
    const names = [...batch.keys()];
    for (let i = 0; i < names.length; i += 50) {
        const some = names.slice(i, i + 50);
        const found = new Map<string, Details>();
        try {
            const { query } = await track(i18n.t("feeds:editorsJob", { count: some.length }), () => service("wikis").query(wikiID, {
                action: "query", list: "users", ususers: some.join("|"), usprop: "editcount|groups|registration",
            }));
            for (const u of query.users)
                found.set(u.name, { userEditCount: u.editcount ?? null, userRegistration: u.registration ?? null, userGroups: u.groups ?? null });
        } catch (e) {
            console.warn("Could not look up editors", e);
            some.forEach(name => known.delete(`${wikiID}:${name}`));
        }
        some.forEach(name => batch.get(name)(found.get(name) ?? NOTHING));
    }
}

const ready: string[] = [];
let running = 0;

function work(): void {
    while (running < PARALLEL && ready.length > 0) {
        running++;
        flush(ready.shift()).finally(() => {
            running--;
            work();
        });
    }
}

export const userInfo: FeedEnricher = {
    id: "user-info",
    permission: "feeds.use",
    provides: "user",
    enrich({ wikiId, user }) {
        if (isIPAddress(user)) return Promise.resolve(NOTHING);
        const key = `${wikiId}:${user}`;
        const existing = known.get(key);
        if (existing && Date.now() - existing.time < KEEP) return existing.details;

        const details = new Promise<Details>(resolve => {
            if (!batches.has(wikiId)) {
                batches.set(wikiId, new Map());
                setTimeout(() => {
                    ready.push(wikiId);
                    work();
                }, batches.size > FEW ? LONG_WAIT : WAIT);
            }
            batches.get(wikiId).set(user, resolve);
        });
        known.set(key, { time: Date.now(), details });
        if (known.size > 5000) known.delete(known.keys().next().value);
        return details;
    },
};
