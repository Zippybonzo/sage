export interface WikiNotification {
    wikiID: string;
    id: number;
    ids: number[];
    type: string;
    date: string;
    isRead: boolean;
    header: string;
    body: string;
    url: string;
    links: { label: string, url: string }[];
}

export interface NotificationList {
    items: WikiNotification[];
    unread: number;
    allowed: boolean;
    failed: string[];
}

const safeURL = (url: unknown): string => typeof url === "string" && /^https:\/\//.test(url) ? url : "";

export function readNotifications(wikiID: string, list: any[]): WikiNotification[] {
    return (list ?? []).filter(n => n.type !== "foreign").map(n => {
        const model = n["*"] ?? n.content ?? {};
        const id = Number(n.id);
        return {
            wikiID, id, ids: [...new Set([id, ...(n.bundledIds ?? []).map(Number)])],
            type: String(n.type), date: n.timestamp?.utciso8601 ?? "", isRead: Boolean(n.read),
            header: String(model.header ?? ""), body: String(model.body ?? ""), url: safeURL(model.links?.primary?.url),
            links: (model.links?.secondary ?? []).map((l: any) => ({ label: String(l.label ?? ""), url: safeURL(l.url) })).filter((l: any) => l.label && l.url).slice(0, 3),
        };
    });
}

export const otherWikis = (list: any[]): string[] => [...new Set((list ?? []).filter(n => n.type === "foreign").flatMap(n => Object.keys(n.sources ?? {})))];

export const newestFirst = (items: WikiNotification[]): WikiNotification[] => [...items].sort((a, b) => b.date.localeCompare(a.date));

export const keyOf = (n: WikiNotification): string => `${n.wikiID}:${n.id}`;
