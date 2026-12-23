import * as React from "react";
import { ExtensionContext, i18n } from "@sage/frontend";
import { Close, Keyboard, NavigateBefore, NavigateNext, ViewSidebar } from "@mui/icons-material";
import HotkeySettings from "./HotkeySettings";
import LayoutSettings from "./LayoutSettings";
import Patrol from "./Patrol";
import { patrolGroup } from "./preferences";
import { closeTab, patrolService, stepTab, tabStore } from "./tabs";

export function activate(ctx: ExtensionContext): void {
    ctx.provide("patrol", patrolService);
    ctx.contribute("window", { namespace: "workspace", Component: Patrol });

    ctx.contribute("workspace.settings", { id: "layout", title: () => i18n.t("patrol:layout.title"), icon: <ViewSidebar />, personal: true, Component: LayoutSettings }, 50);
    ctx.contribute("workspace.settings", { id: "hotkeys", title: () => i18n.t("patrol:hotkeys.title"), icon: <Keyboard />, personal: true, Component: HotkeySettings }, 60);

    ctx.contribute("preferences", patrolGroup, 22);

    const isClosable = () => tabStore.get().active !== tabStore.get().tabs[0]?.key;
    ctx.contribute("patrol.action", {
        id: "tab.close", label: () => i18n.t("patrol:actions.close"), icon: <Close />, hotkey: "x", hidden: true,
        visible: isClosable, run: () => closeTab(tabStore.get().active),
    }, 900);
    ctx.contribute("patrol.action", {
        id: "tab.next", label: () => i18n.t("patrol:actions.next"), icon: <NavigateNext />, hotkey: "]", hidden: true,
        visible: () => true, run: () => stepTab(1),
    }, 910);
    ctx.contribute("patrol.action", {
        id: "tab.previous", label: () => i18n.t("patrol:actions.previous"), icon: <NavigateBefore />, hotkey: "[", hidden: true,
        visible: () => true, run: () => stepTab(-1),
    }, 911);
}
