import { i18n, PreferenceGroup, PreferenceType } from "@sage/frontend";

export function pagePreferences(): PreferenceGroup {
    const t = (key: string) => i18n.t(key) as string;
    return {
        groupId: "appearance",
        name: i18n.t("preferences:appearance.name"),
        preferences: [
            {
                id: "useDarkCSSForPages",
                name: t("page-viewer:preferences.useDarkCSSForPages.name"),
                type: PreferenceType.RADIO,
                default: "respectTheme", 
                options: [
                    {
                        id: "respectTheme",
                        label: t("page-viewer:preferences.useDarkCSSForPages.respectTheme")
                    },
                    {
                        id: "alwaysLight",
                        label: t("page-viewer:preferences.useDarkCSSForPages.alwaysLight")
                    },
                    {
                        id: "alwaysDark",
                        label: t("page-viewer:preferences.useDarkCSSForPages.alwaysDark")
                    }
                ]
            },

            {
                id: "wikiPagePadding",
                name: t("page-viewer:preferences.wikiPagePadding.name"),
                type: PreferenceType.RADIO,
                default: "1rem",
                options: [
                    {
                        id: "0",
                        label: t("page-viewer:preferences.wikiPagePadding.options.0")
                    },
                    {
                        id: "0.5rem",
                        label: t("page-viewer:preferences.wikiPagePadding.options.05rem")
                    },
                    {
                        id: "1rem",
                        label: t("page-viewer:preferences.wikiPagePadding.options.1rem")
                    },
                    {
                        id: "2rem",
                        label: t("page-viewer:preferences.wikiPagePadding.options.2rem")
                    },
                    {
                        id: "3rem",
                        label: t("page-viewer:preferences.wikiPagePadding.options.3rem")
                    }
                ]
            }
        ]
    };
}
