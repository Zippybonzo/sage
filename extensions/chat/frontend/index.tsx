import * as React from "react";
import { can, ExtensionContext, i18n } from "@sage/frontend";
import { Badge } from "@mui/material";
import { Forum } from "@mui/icons-material";
import ChatPanel from "./ChatPanel";
import { panel, unread } from "./store";

function ChatIcon(): JSX.Element {
    const { chat, notices } = unread.useValue();
    return <Badge badgeContent={chat + notices} color="error"><Forum /></Badge>;
}

export function activate(ctx: ExtensionContext): void {
    ctx.contribute("overlay", ChatPanel);
    ctx.contribute("patrol.action", {
        id: "chat.open", label: () => i18n.t("chat:title"), icon: <ChatIcon />, hotkey: "c", group: "app",
        possible: () => can("chat.use"),
        visible: () => can("chat.use"),
        run: () => {
            const { chat, notices } = unread.get();
            panel.set({ open: true, channel: notices > 0 && chat === 0 ? "notices" : panel.get().channel });
        },
    }, 950);
}
