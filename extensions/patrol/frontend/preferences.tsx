import * as React from "react";
import { Keyboard } from "@mui/icons-material";
import { i18n, PreferenceGroup, PreferenceType, service, usePreferences } from "@sage/frontend";
import { HotkeyEditor } from "./HotkeySettings";
import type { Hotkeys } from "./hotkeys";

export type TabLayout = "horizontal" | "vertical";
const NO_HOTKEYS: Hotkeys = {};

export function useUsualLayout(): TabLayout | null {
    const chosen = usePreferences().getPreference("patrol/tabLayout", "workspace");
    return chosen === "horizontal" || chosen === "vertical" ? chosen : null;
}

export function useTabLayout(): TabLayout {
    const { userSettings, workspaceConfig } = service("workspaces").current.useValue();
    const usual = useUsualLayout();
    return (userSettings?.tabLayout ?? usual ?? workspaceConfig.tabLayout ?? "horizontal") as TabLayout;
}

export function useUsualHotkeys(): Hotkeys {
    return usePreferences().getPreference("patrol/hotkeys", NO_HOTKEYS);
}

export function useWorkspaceHotkeys(): Hotkeys {
    const usual = useUsualHotkeys();
    const here = service("workspaces").useSetting<Hotkeys>("hotkeys", NO_HOTKEYS);
    return React.useMemo(() => ({ ...usual, ...here }), [usual, here]);
}

export function patrolGroup(): PreferenceGroup {
    const t = (key: string) => i18n.t(`patrol:${key}`) as string;
    return {
        groupId: "patrol",
        name: t("preferences.name"),
        icon: <Keyboard />,
        preferences: [
            {
                id: "tabLayout", name: t("preferences.tabLayout.name"), type: PreferenceType.RADIO, default: "workspace",
                options: [{ id: "workspace", label: t("preferences.tabLayout.workspace") }, ...["horizontal", "vertical"].map(id => ({ id, label: t(`layout.${id}`) }))],
            },
            {
                id: "hotkeys", name: t("hotkeys.title"), description: t("preferences.hotkeys"), type: PreferenceType.CUSTOM, default: NO_HOTKEYS,
                render: ({ getValue, setValue }) => <HotkeyEditor custom={getValue()} onSave={setValue} />,
            },
        ],
    };
}
