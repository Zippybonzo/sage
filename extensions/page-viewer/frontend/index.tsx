import * as React from "react";
import { can, createStore, ExtensionContext, i18n, service, Services, Store, Subject } from "@sage/frontend";
import { Article, History, OpenInNew, Person, Subject as DiffIcon } from "@mui/icons-material";
import { Box, Typography } from "@mui/material";
import { EditCard, PageCard, UserCard } from "./cards";
import EditList from "./EditList";
import RenderWikiPage from "./RenderWikiPage";
import RevisionView, { View } from "./RevisionView";
import { pagePreferences } from "./preferences";
import { forget, peekDiff, peekRevision, prefetch } from "./wikiData";

const views = new WeakMap<Subject, Store<View>>();

const pageViewer: Services["pageViewer"] = {
    open(wikiID, pageTitle, options) {
        if (!can("pages.view")) return;
        service("patrol").openTab({
            title: pageTitle,
            subtitle: service("wikis").label(wikiID),
            icon: <Article fontSize="small" />,
            subject: { wikiID, pageTitle },
            render: () => <RenderWikiPage wikiID={wikiID} pageTitle={pageTitle} />,
        }, options);
    },
    openRevision(subject, options) {
        if (!can("pages.view")) return;
        const view = createStore<View>(options?.view ?? "diff");
        views.set(subject, view);
        service("patrol").openTab({
            title: subject.pageTitle,
            subtitle: subject.user ?? service("wikis").label(subject.wikiID),
            icon: <DiffIcon fontSize="small" />,
            subject,
            render: () => <RevisionView subject={subject} view={view} />,
        }, options);
    },
    openUser(wikiID, user) {
        if (!can("pages.view")) return;
        service("patrol").openTab({
            title: user,
            subtitle: i18n.t("page-viewer:contributions"),
            icon: <Person fontSize="small" />,
            subject: { wikiID, user },
            render: () => <Box>
                <Typography variant="h6" component="h1" sx={{ px: 2, pt: 1 }}>{i18n.t("page-viewer:contributionsOf", { user })}</Typography>
                <EditList wikiID={wikiID} user={user} />
            </Box>,
        });
    },
    prefetch,
    isReady: ({ wikiID, revisionID }) => Boolean(peekDiff(wikiID, revisionID) && peekRevision(wikiID, revisionID)),
    forget,
};

export function activate(ctx: ExtensionContext): void {
    ctx.provide("pageViewer", pageViewer);
    ctx.contribute("preferences", pagePreferences, 25);
    ctx.contribute("patrol.sidebar", EditCard, 10);
    ctx.contribute("patrol.sidebar", UserCard, 20);
    ctx.contribute("patrol.sidebar", PageCard, 30);

    ctx.contribute("patrol.action", {
        id: "view.history", label: () => i18n.t("page-viewer:actions.history"), icon: <History />, hotkey: "h", group: "view",
        possible: () => can("pages.view"),
        visible: s => Boolean(s?.pageTitle) && can("pages.view"),
        run: s => {
            const view = views.get(s);
            if (view) return view.set(view.get() === "history" ? "diff" : "history");
            service("patrol").openTab({
                title: s.pageTitle,
                subtitle: i18n.t("page-viewer:views.history"),
                icon: <History fontSize="small" />,
                subject: { ...s },
                render: () => <EditList wikiID={s.wikiID} pageTitle={s.pageTitle} highlight={s.revisionID} />,
            });
        },
    }, 200);
    ctx.contribute("patrol.action", {
        id: "view.user", label: () => i18n.t("page-viewer:actions.user"), icon: <Person />, hotkey: "u", group: "view",
        possible: () => can("pages.view"),
        visible: s => Boolean(s?.user) && can("pages.view"),
        run: s => pageViewer.openUser(s.wikiID, s.user),
    }, 210);
    ctx.contribute("patrol.action", {
        id: "view.wiki", label: () => i18n.t("page-viewer:actions.wiki"), icon: <OpenInNew />, hotkey: "o", group: "view",
        visible: s => Boolean(s?.pageTitle || s?.user),
        run: s => {
            const url = s.revisionID ? service("wikis").url(s.wikiID, s.pageTitle, { diff: "prev", oldid: String(s.revisionID) })
                : service("wikis").url(s.wikiID, s.pageTitle ?? `Special:Contributions/${s.user}`);
            window.open(url, "_blank", "noopener,noreferrer");
        },
    }, 220);
}
