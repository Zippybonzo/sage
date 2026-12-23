import { api, can, createStore, i18n, preferences, SageUI } from "@sage/frontend";
import { keyOf, NotificationList, WikiNotification } from "../shared";
import { announce } from "./announce";

const EVERY = 60 * 1000;
const EVERY_HIDDEN = 3 * 60 * 1000;

export const list = createStore<NotificationList | null>(null);
export const problem = createStore("");
export const isOpen = createStore(false);

const setting = (id: string, otherwise: boolean): boolean => preferences().getPreference(`notifications/${id}`, otherwise) === true;
export const isOn = (): boolean => can("notifications.use") && setting("check", true);
export const alertsOn = (): boolean => setting("alert", true);
export const desktopOn = (): boolean => setting("desktop", false);

export const plain = (html: string): string => new DOMParser().parseFromString(html, "text/html").body.textContent.trim();

const known = new Set<string>();
let loading: Promise<void> | null = null;

async function load(): Promise<void> {
    try {
        const found = await api("notifications").get<NotificationList>("list");
        const isFirst = list.get() === null;
        const fresh = found.items.filter(n => !n.isRead && !known.has(keyOf(n)));
        found.items.forEach(n => known.add(keyOf(n)));
        list.set(found);
        problem.set("");
        if (!isFirst && fresh.length > 0 && !isOpen.get()) announce(fresh);
    } catch (e) {
        problem.set(e.message);
    }
}

export function refresh(): Promise<void> {
    loading ??= load().finally(() => { loading = null; });
    return loading;
}

export function follow(): () => void {
    let timer: ReturnType<typeof setTimeout>;
    let last = 0;
    let stopped = false;
    const next = () => {
        clearTimeout(timer);
        if (stopped) return;
        timer = setTimeout(tick, document.hidden ? EVERY_HIDDEN : EVERY);
    };
    const tick = async () => {
        if (isOn() && list.get()?.allowed !== false) {
            last = Date.now();
            await refresh();
        }
        next();
    };
    const onVisible = () => {
        if (document.hidden) return;
        if (Date.now() - last >= EVERY) tick();
        else next();
    };
    document.addEventListener("visibilitychange", onVisible);
    tick();
    return () => {
        stopped = true;
        clearTimeout(timer);
        document.removeEventListener("visibilitychange", onVisible);
    };
}

const change = (matches: (n: WikiNotification) => boolean, isRead: boolean) => {
    const now = list.get();
    const items = now.items.map(n => matches(n) ? { ...n, isRead } : n);
    list.set({ ...now, items, unread: items.filter(n => !n.isRead).length });
};

async function save(matches: (n: WikiNotification) => boolean, isRead: boolean, requests: Record<string, unknown>[]): Promise<void> {
    const before = list.get();
    change(matches, isRead);
    try {
        await Promise.all(requests.map(body => api("notifications").put("read", body)));
    } catch (e) {
        list.set(before);
        SageUI.showSnackbar(i18n.t("notifications:notSaved", { error: e.message }), { variant: "error" });
        refresh();
    }
}

export const mark = (n: WikiNotification, isRead: boolean): Promise<void> =>
    n.isRead === isRead ? Promise.resolve() : save(other => keyOf(other) === keyOf(n), isRead, [{ wikiID: n.wikiID, ids: n.ids.slice(0, 50), isRead }]);

export const markAll = (): Promise<void> => {
    const wikis = [...new Set(list.get().items.filter(n => !n.isRead).map(n => n.wikiID))];
    return save(() => true, true, wikis.map(wikiID => ({ wikiID, all: true })));
};

export function open(n: WikiNotification): void {
    if (n.url) window.open(n.url, "_blank", "noopener");
    mark(n, true);
}

