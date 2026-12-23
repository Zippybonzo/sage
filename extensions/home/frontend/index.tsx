import * as React from "react";
import { ExtensionContext, i18n, service } from "@sage/frontend";
import { Settings } from "@mui/icons-material";
import Home from "./Home";

export function activate(ctx: ExtensionContext): void {
    ctx.contribute("patrol.startTab", () => ({
        title: i18n.t("home:tabTitle"),
        subtitle: i18n.t("home:tabSubtitle"),
        render: () => <Home />,
    }), 10);
    ctx.contribute("home.action", {
        title: () => i18n.t("home:quickActions.settings.title"),
        description: () => i18n.t("home:quickActions.settings.description"),
        icon: <Settings />,
        run: () => service("patrol").openSettings(),
    }, 10);
}
