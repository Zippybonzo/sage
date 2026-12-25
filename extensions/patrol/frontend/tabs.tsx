import * as React from "react";
import { contributionsTo, createStore, i18n, Services, TabSpec } from "@sage/frontend";
import { Settings } from "@mui/icons-material";
import { hotkeyLabel } from "./hotkeys";
import { useWorkspaceHotkeys } from "./preferences";
import WorkspaceSettings, { settingsSection } from "./WorkspaceSettings";

export interface Tab extends TabSpec {
    key: number;
    slot?: string;
}

export const tabStore = createStore<{ tabs: Tab[], active: number }>({ tabs: [], active: 0 });

let nextKey = 1;

export type Pane = "panel" | "main" | "details";
export const paneStore = createStore<Pane>("panel");

export function openTab(spec: TabSpec, options?: { slot?: string }): void {
    paneStore.set("main");
    const { tabs } = tabStore.get();
    const tab: Tab = { ...spec, key: nextKey++, slot: options?.slot };
    if (tab.slot && tabs.some(t => t.slot === tab.slot)) {
        tabStore.set({ tabs: tabs.map(t => t.slot === tab.slot ? tab : t), active: tab.key });
        return;
    }
    tabStore.set({ tabs: [...tabs, tab], active: tab.key });
}

export function selectTab(key: number): void {
    tabStore.set({ ...tabStore.get(), active: key });
}

export function stepTab(by: number): void {
    const { tabs, active } = tabStore.get();
    const index = tabs.findIndex(t => t.key === active);
    selectTab(tabs[(index + by + tabs.length) % tabs.length].key);
}

export function closeTab(key: number): void {
    const { tabs, active } = tabStore.get();
    const index = tabs.findIndex(t => t.key === key);
    if (index <= 0) return; // Don't close the home tab
    const remaining = tabs.filter(t => t.key !== key);
    tabStore.set({ tabs: remaining, active: active === key ? remaining[Math.min(index, remaining.length - 1)].key : active });
}

export const patrolService: Services["patrol"] = {
    openTab,
    openSettings(section) {
        if (section) settingsSection.set(section);
        const open = tabStore.get().tabs.find(t => t.slot === "settings");
        if (open) {
            paneStore.set("main");
            return selectTab(open.key);
        }
        openTab({
            title: i18n.t("patrol:settings.tabTitle"),
            subtitle: i18n.t("patrol:settings.tabSubtitle"),
            icon: <Settings fontSize="small" />,
            render: () => <WorkspaceSettings />,
        }, { slot: "settings" });
    },
    useHotkey(actionID) {
        const custom = useWorkspaceHotkeys();
        const action = contributionsTo("patrol.action").find(a => a.id === actionID);
        return action ? hotkeyLabel(action, custom) : "";
    },
};
