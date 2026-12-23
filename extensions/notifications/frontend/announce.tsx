import * as React from "react";
import { Button } from "@mui/material";
import { i18n, SageUI, service } from "@sage/frontend";
import { WikiNotification } from "../shared";
import { alertsOn, desktopOn, isOpen, open, plain } from "./store";

export function announce(fresh: WikiNotification[]): void {
    const one = fresh.length === 1 ? fresh[0] : null;
    const text = one ? plain(one.header) : i18n.t("notifications:new", { count: fresh.length }) as string;
    const show = () => one ? open(one) : isOpen.set(true);

    if (alertsOn()) {
        SageUI.showSnackbar(text, {
            variant: "info", autoHideDuration: 10000,
            action: <Button color="inherit" size="small" onClick={show}>{i18n.t("notifications:open")}</Button>,
        });
    }

    if (desktopOn() && document.hidden && "Notification" in window && Notification.permission === "granted") {
        try {
            const popup = new Notification(one ? service("wikis").label(one.wikiID) : "Sage", { body: text, tag: "sage-wiki-notifications" });
            popup.onclick = () => {
                window.focus();
                show();
                popup.close();
            };
        } catch (e) {
            console.debug("This browser has no desktop notifications", e);
        }
    }
}
