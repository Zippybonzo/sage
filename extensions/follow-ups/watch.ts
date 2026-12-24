import { isIPAddress } from "../../common/src/wiki/users";

export type Event = "blocked" | "reported" | "protected";

export interface Watch {
    kind: "user" | "page";
    wikiID: string;
    name: string;
    since: number;
    waiting: Event[];
    told: Event[];
}

export interface News { kind: Watch["kind"], wikiID: string, name: string, event: Event, board?: string, by?: string, duration?: string }

export interface Done { action: string, wikiID: string, user?: string, pageTitle?: string, goodFaith?: boolean }

export const LASTS = 24 * 60 * 60 * 1000;
export const SKEW = 2 * 60 * 1000;
const MAX_WATCHES = 100;

const REVERTS = ["rollback", "undo", "warn"];
const REPORTS = ["report", "reportUsername", "reportSockpuppets", "reportEditWar"];

export const BOARDS = [
    "Wikipedia:Administrator intervention against vandalism",
    "Wikipedia:Administrator intervention against vandalism/TB2",
    "Wikipedia:Usernames for administrator attention",
    "Wikipedia:Usernames for administrator attention/Bot",
    "Wikipedia:Administrators' noticeboard/Edit warring",
];

export const current = (watches: Watch[], now: number): Watch[] => watches.filter(w => now - w.since < LASTS);

function change(watches: Watch[], kind: Watch["kind"], wikiID: string, name: string, now: number, add: Event[], drop: Event[]): Watch[] {
    const same = (w: Watch) => w.kind === kind && w.wikiID === wikiID && w.name === name;
    const found = watches.find(same);
    if (!found && add.length === 0) return watches;
    const told = [...new Set([...found?.told ?? [], ...drop])];
    const waiting = [...new Set([...found?.waiting ?? [], ...add])].filter(e => !told.includes(e));
    const next = { kind, wikiID, name, since: add.length ? now : found.since, waiting, told };
    return [...watches.filter(w => !same(w)), next].slice(-MAX_WATCHES);
}

export function follow(watches: Watch[], { action, wikiID, user, pageTitle, goodFaith }: Done, now: number): Watch[] {
    const live = current(watches, now);
    const onUser = (add: Event[], drop: Event[] = []) => user ? change(live, "user", wikiID, user, now, add, drop) : live;
    const onPage = (add: Event[], drop: Event[] = []) => pageTitle ? change(live, "page", wikiID, pageTitle.replace(/_/g, " "), now, add, drop) : live;

    if (REVERTS.includes(action) && !goodFaith) return onUser(wikiID === "enwiki" ? ["reported", "blocked"] : ["blocked"]);
    if (REPORTS.includes(action)) return onUser(["blocked"], ["reported"]);
    if (action === "block") return onUser([], ["blocked", "reported"]);
    if (action === "requestProtection") return onPage(["protected"]);
    if (action === "protect" || action === "pendingChanges") return onPage([], ["protected"]);
    return live;
}

export function settle(watches: Watch[], news: News[]): { watches: Watch[], fresh: News[] } {
    const fresh: News[] = [];
    let next = watches;
    for (const item of news) {
        next = next.map(w => {
            if (w.kind !== item.kind || w.wikiID !== item.wikiID || w.name !== item.name || !w.waiting.includes(item.event)) return w;
            fresh.push(item);
            const done: Event[] = item.event === "blocked" ? ["blocked", "reported"] : [item.event];
            return { ...w, waiting: w.waiting.filter(e => !done.includes(e)), told: [...w.told, ...done] };
        });
    }
    return { watches: next, fresh };
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function findReport(wikitext: string, user: string): { by?: string } | null {
    const name = escapeRegExp(user).replace(/[ _]/g, "[ _]");
    const template = `\\{\\{\\s*(?:(?:ip)?vandal|userlinks|user-uaa)\\s*\\|\\s*(?:1\\s*=\\s*)?${name}\\s*[|}]`;
    const heading = `==\\s*\\[\\[\\s*User:${name}\\s*\\]\\]\\s*reported by`;
    const text = wikitext.replace(/<!--[\s\S]*?-->/g, "");
    const found = new RegExp(`${template}|${heading}`, "i").exec(text);
    if (!found) return null;
    const rest = text.slice(found.index + found[0].length);
    const reporter = /^\s*\[\[\s*User:([^\]|#/]+)/i.exec(found[0].startsWith("=") ? rest : "");
    if (reporter) return { by: reporter[1].trim() };
    const signed = /^.*?\(UTC\)/.exec(rest.split("\n")[0])?.[0] ?? "";
    const links = [...signed.matchAll(/\[\[\s*(?:User(?:[ _]talk)?:|Special:Contrib(?:ution)?s\/)([^\]|#/]+)/gi)];
    return { by: links[links.length - 1]?.[1].trim() };
}

const HOUR = 60 * 60 * 1000;

const count = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;

export function blockLength(duration: string, from: number): string | undefined {
    if (/^(infinit[ey]|indefinite|never)$/i.test(duration)) return "infinite";
    if (!/^\d{4}-/.test(duration)) return duration || undefined;
    const hours = Math.round((new Date(duration).getTime() - from) / HOUR);
    const days = Math.round(hours / 24);
    const months = Math.round(days / 30.44);
    if (hours < 72) return count(hours, "hour");
    if (days >= 365 && days % 365 <= 1) return count(Math.floor(days / 365), "year");
    if (days >= 28 && Math.abs(days - months * 30.44) <= 2) return count(months, "month");
    return days % 7 === 0 ? count(days / 7, "week") : count(days, "day");
}

export interface LogEvent { type: string, action: string, timestamp: string }

export const isProtection = (e: LogEvent, since: number): boolean => new Date(e.timestamp).getTime() >= since - SKEW
    && (e.type === "protect" && ["protect", "modify"].includes(e.action) || e.type === "stable" && ["config", "modify"].includes(e.action));

export interface Change { wiki: string, type: string, title: string, timestamp: number, log_type?: string, log_action?: string, user?: string, log_params?: { duration?: string } }

export function hear(watches: Watch[], change: Change): { news: News[], look: Watch[] } {
    const { wiki, type, title, log_type: log, log_action: action } = change;
    const here = watches.filter(w => w.wikiID === wiki && w.waiting.length > 0);
    const told = (found: Watch[], event: Event, duration?: string) => ({
        news: found.filter(w => w.waiting.includes(event) && change.timestamp * 1000 >= w.since - SKEW).map(w => ({ kind: w.kind, wikiID: wiki, name: w.name, event, by: change.user, duration })),
        look: [] as Watch[],
    });

    if (type === "edit" && wiki === "enwiki" && BOARDS.includes(title)) return { news: [], look: here.filter(w => w.waiting.includes("reported")) };
    if (type !== "log") return { news: [], look: [] };
    if (log === "block" && ["block", "reblock"].includes(action)) {
        const name = title.replace(/^[^:]+:/, "");
        if (name.includes("/")) return { news: [], look: here.filter(w => w.waiting.includes("blocked") && isIPAddress(w.name)) };
        return told(here.filter(w => w.kind === "user" && w.name === name), "blocked", blockLength(change.log_params?.duration ?? "", change.timestamp * 1000));
    }
    if (log === "protect" && ["protect", "modify"].includes(action) || log === "stable" && ["config", "modify"].includes(action))
        return told(here.filter(w => w.kind === "page" && w.name === title), "protected");
    return { news: [], look: [] };
}
