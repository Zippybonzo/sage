import * as React from "react";
import { useTranslation } from "react-i18next";
import { Button, Stack, Typography } from "@mui/material";
import { contributionsTo, service } from "@sage/frontend";
import { feedWikis } from "../../../common/src/wiki/scope";
import { useActiveFeed } from "./active";
import Feed from "./Feed";
import { editKey, handledStore } from "./handled";

export default function FeedPanel(): JSX.Element {
    const { t } = useTranslation();
    const { canManage, on } = service("workspaces");
    const feed = useActiveFeed();

    React.useEffect(() => on("activity", ({ wikiID, revisionID, username }) => {
        if (revisionID) handledStore.set({ ...handledStore.get(), [editKey(wikiID, revisionID)]: username.replace(/^[^:]+:/, "") });
    }), []);

    if (!feed) {
        return <Stack spacing={1} sx={{ textAlign: "center", p: 2 }}>
            <Typography variant="h6">{t("feeds:feeddrawer.empty.title")}</Typography>
            <Typography>{canManage() ? t("feeds:feeddrawer.empty.description") : t("feeds:feeddrawer.empty.member")}</Typography>
            {canManage() && <Button variant="outlined" onClick={() => service("patrol").openSettings("feeds")}>
                {t("feeds:feeddrawer.empty.openFeedPreferences")}
            </Button>}
        </Stack>;
    }

    const parts = [...contributionsTo("feed.source"), ...contributionsTo("feed.enricher")].map(p => p.id);
    const wikis = feedWikis(feed.wikis, service("wikis").chosen());
    return <Feed key={`${feed.id}:${feed.source}:${wikis}:${parts}`} config={{ ...feed, wikis }} />;
}
