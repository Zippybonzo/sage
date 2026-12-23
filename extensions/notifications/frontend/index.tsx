import * as React from "react";
import { Badge, IconButton, Tooltip } from "@mui/material";
import { Notifications } from "@mui/icons-material";
import { can, ExtensionContext, i18n, PreferenceGroup, PreferenceType, SageUI, usePreferences } from "@sage/frontend";
import NotificationPanel from "./NotificationPanel";
import { isOn, isOpen, list } from "./store";

function Bell(): JSX.Element {
    const found = list.useValue();
    return <Badge badgeContent={found?.unread ?? 0} color="error" max={99}><Notifications /></Badge>;
}

function HeaderBell(): JSX.Element {
    const found = list.useValue();
    usePreferences();
    if (!isOn()) return null;
    const label = found?.unread ? i18n.t("notifications:titleUnread", { count: found.unread }) as string : i18n.t("notifications:title") as string;
    return <Tooltip title={label}><IconButton color="inherit" aria-label={label} onClick={() => isOpen.set(true)}><Bell /></IconButton></Tooltip>;
}

async function askForDesktop(value: boolean): Promise<void> {
    if (!value) return;
    const answer = "Notification" in window ? await Notification.requestPermission() : "denied";
    if (answer !== "granted") SageUI.showSnackbar(i18n.t("notifications:preferences.desktop.blocked"), { variant: "warning" });
}

function preferenceGroup(): PreferenceGroup | null {
    if (!can("notifications.use")) return null;
    const { t } = i18n;
    const toggle = (id: string, otherwise: boolean, onChange?: (value: boolean) => void) => ({
        id, name: t(`notifications:preferences.${id}.name`), description: t(`notifications:preferences.${id}.description`), type: PreferenceType.SWITCH, default: otherwise, onChange,
    });
    return {
        groupId: "notifications", name: t("notifications:title"), icon: <Notifications />,
        preferences: [toggle("check", true), toggle("alert", true), toggle("desktop", false, askForDesktop)],
    };
}

export function activate(ctx: ExtensionContext): void {
    ctx.contribute("overlay", NotificationPanel);
    ctx.contribute("header", HeaderBell);
    ctx.contribute("preferences", preferenceGroup, 35);
    ctx.contribute("patrol.action", {
        id: "notifications.open", label: () => i18n.t("notifications:title"), icon: <Bell />, hotkey: "shift+n", group: "app",
        visible: isOn, run: () => isOpen.set(true),
    }, 960);
}
