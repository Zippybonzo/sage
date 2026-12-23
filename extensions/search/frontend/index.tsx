import * as React from "react";
import { createStore, ExtensionContext, i18n } from "@sage/frontend";
import { Search } from "@mui/icons-material";
import SearchDialog, { canSearch } from "./SearchDialog";

const isOpen = createStore(false);
const open = () => { if (canSearch()) isOpen.set(true); };

function Overlay() {
    return <SearchDialog open={isOpen.useValue()} onClose={() => isOpen.set(false)} />;
}

export function activate(ctx: ExtensionContext): void {
    ctx.provide("search", { open });
    ctx.contribute("overlay", Overlay);
    ctx.contribute("patrol.action", {
        id: "search.open", label: () => i18n.t("search:title"), icon: <Search />, hotkey: "/", group: "app",
        possible: canSearch, visible: canSearch, run: open,
    }, 960);
    ctx.contribute("home.action", {
        title: () => i18n.t("search:homeAction.title"),
        description: () => i18n.t("search:homeAction.description"),
        icon: <Search />,
        visible: canSearch,
        run: open,
    }, 5);
}
