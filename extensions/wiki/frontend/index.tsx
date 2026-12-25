import * as React from "react";
import { api, createStore, ExtensionContext, i18n, PageAccess, service, Services, Subject, track, wikiSupport } from "@sage/frontend";
import { Public } from "@mui/icons-material";
import { expand, isEvery } from "../../../common/src/wiki/scope";
import WikiSettings from "./WikiSettings";
import { useNamespaces } from "./namespaces";

type Access = { rights: ReadonlySet<string> | null, error: string };

const PRACTICE: Access = { rights: new Set(["edit", "rollback", "patrol", "protect", "stablesettings", "block", "delete"]), error: "" };
const UNKNOWN: Access = { rights: null, error: "" };

const ASK_UP_TO = 15;
const NAMED = 2;

const access = createStore<Record<string, Access>>({});
const checking = new Set<string>();

async function checkRights(wikiID: string): Promise<void> {
    if (checking.has(wikiID)) return;
    checking.add(wikiID);
    let result: Access;
    try {
        const found = await track(i18n.t("wiki:jobs.rights", { wiki: wikis.label(wikiID) }), () => api("wiki").get<{ rights: string[], blocked: boolean }>("rights", {
            workspaceID: service("workspaces").current.get().sageWorkspaceID, wikiID,
        }));
        result = found.blocked ? { rights: new Set(), error: i18n.t("wiki:blocked") } : { rights: new Set(found.rights), error: "" };
    } catch (e) {
        result = { rights: null, error: e.message };
    }
    checking.delete(wikiID);
    access.set({ ...access.get(), [wikiID]: result });
}

const pages = createStore<Record<string, PageAccess>>({});
const checkingPages = new Set<string>();
const pageKey = (s: Subject) => `${s.wikiID}:${s.revisionID || s.pageTitle}`;
const isPractice = () => service("workspaces").current.get()?.workspaceConfig.practice;

async function checkPage(subject: Subject, canPatrol: boolean): Promise<void> {
    const key = pageKey(subject);
    if (checkingPages.has(key)) return;
    checkingPages.add(key);
    try {
        const found = await track(i18n.t("wiki:jobs.page", { page: subject.pageTitle }), () => api("wiki").get<PageAccess>("page", {
            workspaceID: service("workspaces").current.get().sageWorkspaceID, wikiID: subject.wikiID,
            ...(subject.revisionID ? { revisionID: String(subject.revisionID) } : { pageTitle: subject.pageTitle }),
            ...(canPatrol && { patrol: "1" }),
        }));
        pages.set(Object.fromEntries([...Object.entries(pages.get()).slice(-100), [key, found]]));
    } catch (e) {
        console.warn("Could not check the page", e);
    }
    checkingPages.delete(key);
}

const everyWiki = () => Object.keys(wikiSupport());

const TOO_MANY = 429;
const TRIES = 3;
const MINUTE = 60 * 1000;
const SPARE_ABOVE = 120;
let limitedUntil = 0;
let sent: number[] = [];

const sentLately = (): number[] => sent = sent.filter(time => Date.now() - time < MINUTE);

async function ask(url: string, tried = 1): Promise<Response> {
    sentLately().push(Date.now());
    const response = await fetch(url);
    if (response.status !== TOO_MANY) return response;
    const seconds = Math.min(Number(response.headers.get("retry-after")) || tried, 10);
    limitedUntil = Date.now() + seconds * 1000;
    if (tried >= TRIES) return response;
    await new Promise(resolve => setTimeout(resolve, seconds * 1000 + Math.random() * 500));
    return ask(url, tried + 1);
}

const wikis: Services["wikis"] = {
    chosen: () => expand(service("workspaces").current.get()?.workspaceConfig.wikis, everyWiki()),
    main() {
        const all = wikis.chosen();
        return all.includes("enwiki") ? "enwiki" : all[0];
    },
    describe(ids) {
        if (isEvery(ids) || ids.length === everyWiki().length) return i18n.t("wiki:every");
        const some = ids.length > NAMED + 1 ? ids.slice(0, NAMED) : ids;
        const names = some.map(wikis.label).join(", ");
        return some.length === ids.length ? names : i18n.t("wiki:andMore", { wikis: names, count: ids.length - some.length });
    },
    prepare(wikiID) {
        if (!isPractice() && !access.get()[wikiID]) checkRights(wikiID);
    },
    isBusy: () => Date.now() < limitedUntil || sentLately().length >= SPARE_ABOVE,
    label(wikiID) {
        const wiki = wikiSupport()[wikiID];
        if (!wiki) return wikiID;
        return wiki.langName === "Special" ? wiki.name : `${wiki.langName} ${wiki.name}`;
    },
    url(wikiID, pageTitle, params = {}) {
        const query = new URLSearchParams({ title: pageTitle.replace(/ /g, "_"), ...params });
        return `${wikiSupport()[wikiID]?.url}/w/index.php?${query}`;
    },
    async query(wikiID, params) {
        const wiki = wikiSupport()[wikiID];
        if (!wiki) throw new Error(i18n.t("wiki:unknown", { wikiID }));
        // origin=* makes this an anonymous request, so it never uses the user's wiki login
        const query = new URLSearchParams({ ...params, format: "json", formatversion: "2", origin: "*" });
        const response = await ask(`${wiki.url}/w/api.php?${query}`);
        if (!response.ok) throw new Error(i18n.t("wiki:httpError", { status: response.status }));
        const data = await response.json();
        if (data.error) throw new Error(data.error.info ?? data.error.code);
        return data;
    },
    useRights(wikiID) {
        const practice = service("workspaces").current.useValue()?.workspaceConfig.practice;
        const found = access.useValue()[wikiID];
        React.useEffect(() => { if (wikiID && !practice && !found) checkRights(wikiID); }, [wikiID, practice]);
        const result = !wikiID ? UNKNOWN : practice ? PRACTICE : found ?? UNKNOWN;
        return { ...result, retry: () => { checkRights(wikiID); } };
    },
    useAllRights() {
        const workspace = service("workspaces").current.useValue();
        const { practice, wikis: chosen = [] } = workspace?.workspaceConfig ?? {};
        const many = isEvery(chosen) || chosen.length > ASK_UP_TO;
        const ids = many ? [] : chosen;
        const found = access.useValue();
        React.useEffect(() => { if (!practice) ids.filter(id => !found[id]).forEach(checkRights); }, [String(ids), practice]);
        if (!workspace) return new Set(["edit", ...Object.values(found).flatMap(a => [...a.rights ?? []])]);
        if (practice || many) return PRACTICE.rights;
        if (!ids.every(id => found[id])) return null;
        return new Set(ids.flatMap(id => [...found[id].rights ?? []]));
    },
    usePageAccess(subject) {
        pages.useValue();
        const rights = access.useValue()[subject?.wikiID]?.rights;
        const key = subject?.pageTitle && rights && !isPractice() ? pageKey(subject) : "";
        React.useEffect(() => { if (key) checkPage(subject, rights.has("patrol")); }, [key, subject]);
    },
    pageAccess: subject => pages.get()[pageKey(subject)] ?? null,
    useNamespaces,
};

export function activate(ctx: ExtensionContext): void {
    ctx.provide("wikis", wikis);
    ctx.contribute("workspace.settings", { id: "wikis", title: () => i18n.t("wiki:settings.title"), icon: <Public />, Component: WikiSettings }, 20);
    ctx.contribute("workspace.check", {
        title: () => i18n.t("wiki:check.title"),
        description: () => i18n.t("wiki:check.description"),
        problem: () => i18n.t("wiki:check.problem"),
        settings: "wikis",
        required: true,
        passes: w => (w.workspaceConfig.wikis?.length ?? 0) > 0,
    }, 10);
}
