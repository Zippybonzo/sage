import * as React from "react";
import { can, contributionsTo, ExtensionContext, i18n, SageUI, service, Subject, wikiSupport, Workspace } from "@sage/frontend";
import { DoneAll, DynamicFeed, SkipNext, SkipPrevious, SwapVert } from "@mui/icons-material";
import { expand, feedWikis } from "../../../common/src/wiki/scope";
import { pickNext } from "../pace";
import { openEdit, showEdit } from "./Feed";
import { latest, nextFeed, step, upcoming } from "./active";
import CaughtUp from "./CaughtUp";
import FeedPanel from "./FeedPanel";
import FeedSettings from "./FeedSettings";
import { openStore, seenStore } from "./handled";
import { performanceGroup } from "./preferences";
import { isReady } from "./prefetch";
import { userInfo } from "./userInfo";

const hasFeeds = () => can("feeds.use") && (service("workspaces").current.get()?.workspaceConfig.feeds?.length ?? 0) > 0;

const nextEdit = () => pickNext(upcoming.get().filter(e => !seenStore.get().has(e.id)), isReady);

const CAUGHT_UP = "caughtUp";

function showNext(): void {
    const again = step(1);
    const edit = again ?? nextEdit();
    if (again) return showEdit(again);
    if (edit) return openEdit(edit);
    openStore.set(CAUGHT_UP);
    service("patrol").openTab({
        title: i18n.t("feeds:caughtUp.tab"),
        icon: <DoneAll fontSize="small" />,
        render: () => <CaughtUp onNext={showNext} />,
    }, { slot: "feed" });
}

function next({ wikiID, revisionID }: Subject): boolean {
    const now = latest();
    if (!revisionID || !hasFeeds() || now?.wikiId !== wikiID || now.revisionID !== revisionID || openStore.get() !== now.id) return false;
    showNext();
    return true;
}

const broken = (w: Workspace) => (w.workspaceConfig.feeds ?? []).filter(feed =>
    !contributionsTo("feed.source").some(s => s.id === feed.source) || feedWikis(feed.wikis, expand(w.workspaceConfig.wikis, Object.keys(wikiSupport()))).length === 0);

export function activate(ctx: ExtensionContext): void {
    ctx.provide("feeds", { next });
    ctx.contribute("patrol.panel", () => can("feeds.use") ? <FeedPanel /> : null);
    ctx.contribute("workspace.settings", { id: "feeds", title: () => i18n.t("feeds:settings.title"), icon: <DynamicFeed />, Component: FeedSettings }, 30);
    ctx.contribute("preferences", performanceGroup, 40);
    ctx.contribute("feed.enricher", userInfo);
    ctx.contribute("workspace.check", {
        title: () => i18n.t("feeds:check.title"),
        description: () => i18n.t("feeds:check.description"),
        settings: "feeds",
        passes: w => (w.workspaceConfig.feeds?.length ?? 0) > 0,
    }, 20);
    ctx.contribute("workspace.check", {
        title: () => i18n.t("feeds:check.broken"),
        description: () => i18n.t("feeds:check.brokenDescription"),
        settings: "feeds",
        onlyWhenFailing: true,
        passes: w => broken(w).length === 0,
    }, 25);
    ctx.contribute("patrol.action", {
        id: "feed.previous", label: () => i18n.t("feeds:previousEdit"), icon: <SkipPrevious />, hotkey: "arrowleft", group: "feed",
        possible: () => can("feeds.use"), visible: hasFeeds,
        run: () => {
            const edit = openStore.get() === CAUGHT_UP ? latest() : step(-1);
            if (edit) showEdit(edit);
            else SageUI.showSnackbar(i18n.t("feeds:noPrevious"), { variant: "info" });
        },
    }, 4);
    ctx.contribute("patrol.action", {
        id: "feed.next", label: () => i18n.t("feeds:nextEdit"), icon: <SkipNext />, hotkey: "arrowright space n", group: "feed",
        possible: () => can("feeds.use"),
        visible: hasFeeds,
        run: showNext,
    }, 5);
    ctx.contribute("patrol.action", {
        id: "feed.switch", label: () => i18n.t("feeds:nextFeed"), icon: <SwapVert />, hotkey: "f", hidden: true,
        possible: () => can("feeds.use"),
        visible: () => can("feeds.use") && (service("workspaces").current.get()?.workspaceConfig.feeds?.length ?? 0) > 1, run: nextFeed,
    }, 6);
}
