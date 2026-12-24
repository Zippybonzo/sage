import { isIPAddress, isUnregistered } from "../../common/src/wiki/users";

export interface FeedFilters {
    namespaces: number[];
    users: "all" | "registered" | "unregistered";
    maxEditCount: number | null;
    maxAccountDays: number | null;
    ignoreTrusted: boolean;
    ignoreUsers: string[];
    bots: boolean;
    minor: boolean;
    pages: "all" | "new" | "existing";
    minRisk: number | null;
    minSize: number;
    keywords: string[];
    hideHandled: boolean;
    hideViewed: boolean;
}

export const DEFAULT_FILTERS: FeedFilters = {
    namespaces: [], users: "all", maxEditCount: null, maxAccountDays: null, ignoreTrusted: false, ignoreUsers: [],
    bots: false, minor: true, pages: "all", minRisk: null, minSize: 0, keywords: [], hideHandled: false, hideViewed: false,
};

const TRUSTED = [
    "sysop", "bureaucrat", "checkuser", "suppress", "steward", "bot", "rollbacker", "rollback", "patroller",
    "autopatrolled", "autoreviewer", "autoreview", "reviewer", "editor", "eliminator", "interface-admin",
    "templateeditor", "extendedmover", "filemover", "abusefilter", "abusefilter-helper",
];

export interface FilterableEdit {
    pageTitle: string;
    summary: string;
    user: string;
    namespace?: number;
    minor?: boolean;
    bot?: boolean;
    isNewPage?: boolean;
    diff: number;
    revertRisk?: number | null;
    userEditCount?: number | null;
    userRegistration?: string | null;
    userGroups?: string[] | null;
}

export const needsUser = (f: FeedFilters): boolean => !f.bots || f.maxEditCount !== null || f.maxAccountDays !== null || f.ignoreTrusted;
export const needsRisk = (f: FeedFilters): boolean => f.minRisk !== null;

export const withoutEditFilters = (f: FeedFilters): FeedFilters =>
    ({ ...f, minor: true, pages: "all", minRisk: null, minSize: 0, hideHandled: false });

const sameName = (a: string, b: string) => {
    const normal = (name: string) => name.replace(/_/g, " ").trim().replace(/^./, c => c.toUpperCase());
    return normal(a) === normal(b);
};

export function matchesBasics(edit: FilterableEdit, f: FeedFilters): boolean {
    if (f.namespaces.length > 0 && !f.namespaces.includes(edit.namespace ?? 0)) return false;
    if (f.users !== "all" && isUnregistered(edit.user) !== (f.users === "unregistered")) return false;
    if (edit.bot && !f.bots) return false;
    if (edit.minor && !f.minor) return false;
    if (f.pages !== "all" && Boolean(edit.isNewPage) !== (f.pages === "new")) return false;
    if (Math.abs(edit.diff) < f.minSize) return false;
    if (f.ignoreUsers.some(name => sameName(name, edit.user))) return false;
    if (f.keywords.length > 0) {
        const text = `${edit.pageTitle}\n${edit.summary}`.toLowerCase();
        if (!f.keywords.some(k => text.includes(k.toLowerCase()))) return false;
    }
    return true;
}

export function matchesUser(edit: FilterableEdit, f: FeedFilters, now = Date.now()): boolean {
    if (!f.bots && edit.userGroups?.includes("bot")) return false;
    if (f.ignoreTrusted && edit.userGroups?.some(g => TRUSTED.includes(g))) return false;
    if (isIPAddress(edit.user)) return true;
    if (f.maxEditCount !== null && !(edit.userEditCount != null && edit.userEditCount <= f.maxEditCount)) return false;
    if (f.maxAccountDays !== null) {
        if (!edit.userRegistration) return false;
        if ((now - new Date(edit.userRegistration).getTime()) / 86400000 > f.maxAccountDays) return false;
    }
    return true;
}

export const matchesRisk = (edit: FilterableEdit, f: FeedFilters): boolean =>
    f.minRisk === null || (edit.revertRisk != null && edit.revertRisk * 100 >= f.minRisk);

export function cleanFilters(value: any): FeedFilters {
    const v = value && typeof value === "object" ? value : {};
    const number = (n: unknown, max: number) => typeof n === "number" && Number.isFinite(n) && n >= 0 ? Math.min(Math.round(n), max) : null;
    const strings = (list: unknown, count: number, length: number) => Array.isArray(list)
        ? [...new Set(list.filter(s => typeof s === "string").map((s: string) => s.trim().slice(0, length)).filter(Boolean))].slice(0, count) : [];
    const oneOf = <T extends string>(x: unknown, options: T[]): T => options.includes(x as T) ? x as T : options[0];
    const flag = (x: unknown, fallback: boolean) => typeof x === "boolean" ? x : fallback;
    return {
        namespaces: Array.isArray(v.namespaces) ? v.namespaces.filter((n: unknown) => Number.isInteger(n)).slice(0, 50) : [],
        users: oneOf(v.users, ["all", "registered", "unregistered"]),
        maxEditCount: number(v.maxEditCount, 1000000),
        maxAccountDays: number(v.maxAccountDays, 10000),
        ignoreTrusted: flag(v.ignoreTrusted, false),
        ignoreUsers: strings(v.ignoreUsers, 100, 85),
        bots: flag(v.bots, false),
        minor: flag(v.minor, true),
        pages: oneOf(v.pages, ["all", "new", "existing"]),
        minRisk: number(v.minRisk, 100),
        minSize: number(v.minSize, 10000000) ?? 0,
        keywords: strings(v.keywords, 50, 100),
        hideHandled: flag(v.hideHandled, false),
        hideViewed: flag(v.hideViewed, false),
    };
}
