import i18n from "../i18n";

type ErrorParams = Record<string, string | number | { key: string, params?: ErrorParams }>;

function errorText(key: string, params: ErrorParams = {}): string {
    const texts = Object.fromEntries(Object.entries(params).map(([name, value]) =>
        [name, typeof value === "object" ? errorText(value.key, value.params) : value]));
    return i18n.exists(key) ? i18n.t(key, { ...texts, interpolation: { skipOnVariables: true } }).trim() : key;
}

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
    const response = await fetch(url, {
        method,
        headers: body === undefined ? undefined : { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error ? errorText(data.error, data.params) : i18n.t("errors:server.internal"));
    return data as T;
}

export function api(extension: string) {
    const url = (path: string, query?: Record<string, string>) =>
        `/api/ext/${extension}/${path}${query ? `?${new URLSearchParams(query)}` : ""}`;
    return {
        get: <T>(path: string, query?: Record<string, string>) => request<T>("GET", url(path, query)),
        put: <T>(path: string, body: unknown) => request<T>("PUT", url(path), body),
        delete: <T>(path: string, body: unknown) => request<T>("DELETE", url(path), body),
    };
}
