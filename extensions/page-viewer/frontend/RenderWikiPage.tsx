// Loads and renders a wiki page for reading
import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, LinearProgress } from "@mui/material";
import { service, track } from "@sage/frontend";
import useLoad from "./useLoad";
import WikiPageFrame from "./WikiPageFrame";

export default function RenderWikiPage(props: { wikiID: string, pageTitle: string, revisionID?: number }): JSX.Element {
    const { t } = useTranslation();
    const { wikiID, pageTitle, revisionID } = props;
    const { data, error } = useLoad(`${wikiID}:${pageTitle}:${revisionID}`, async () => {
        const { parse } = await track(t("page-viewer:jobs.render", { of: pageTitle }), () => service("wikis").query(wikiID, {
            action: "parse", prop: "text", ...(revisionID ? { oldid: String(revisionID) } : { page: pageTitle, redirects: "1" }),
        }));
        return parse.text as string;
    });

    if (error) return <Alert severity="error">{t("page-viewer:MWPageLoadError", { error })}</Alert>;
    return data === null ? <LinearProgress /> : <WikiPageFrame pageHTML={data} />;
}
