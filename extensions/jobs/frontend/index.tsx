import * as React from "react";
import { Cancel } from "@mui/icons-material";
import { ExtensionContext, i18n } from "@sage/frontend";
import ActionToasts from "./ActionToasts";
import { canCancel, cancelNewest, queue } from "./queue";
import StatusBar from "./StatusBar";

export function activate(ctx: ExtensionContext): void {
    ctx.provide("jobs", queue);
    ctx.contribute("patrol.statusbar", StatusBar);
    ctx.contribute("patrol.overlay", ActionToasts);
    ctx.contribute("patrol.action", {
        id: "job.cancel", label: () => i18n.t("jobs:cancelWaiting"), icon: <Cancel />, hotkey: "escape", hidden: true,
        visible: canCancel, run: cancelNewest,
    }, 890);
}
