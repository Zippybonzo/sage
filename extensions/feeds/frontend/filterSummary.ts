import { FeedFilters, i18n } from "@sage/frontend";

export default function filterSummary(f: FeedFilters, namespaceName: (id: number) => string): string[] {
    const t = (key: string, values?: Record<string, unknown>) => i18n.t(`feeds:summary.${key}`, values) as string;
    const some = (list: string[]) => list.slice(0, 2).join(", ") + (list.length > 2 ? ` +${list.length - 2}` : "");
    return [
        f.minRisk !== null && t("risk", { risk: (f.minRisk / 100).toLocaleString(i18n.language, { style: "percent" }) }),
        f.namespaces.length > 0 && some(f.namespaces.map(namespaceName)),
        f.users !== "all" && i18n.t(`feeds:filters.users.${f.users}`) as string,
        f.maxEditCount !== null && t("edits", { edits: f.maxEditCount.toLocaleString(i18n.language) }),
        f.maxAccountDays !== null && t("days", { count: f.maxAccountDays }),
        f.pages !== "all" && t(f.pages),
        f.minSize > 0 && t("size", { bytes: f.minSize.toLocaleString(i18n.language) }),
        f.keywords.length > 0 && some(f.keywords.map(k => `“${k}”`)),
        f.ignoreTrusted && t("trusted"),
        f.ignoreUsers.length > 0 && t("users", { count: f.ignoreUsers.length }),
        !f.minor && t("minor"),
        f.bots && t("bots"),
        f.hideHandled && t("handled"),
        f.hideViewed && t("viewed"),
    ].filter(Boolean) as string[];
}
