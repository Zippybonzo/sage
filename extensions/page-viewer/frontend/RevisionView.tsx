import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Box, LinearProgress, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { Store, Subject } from "@sage/frontend";
import DiffView from "./DiffView";
import EditList from "./EditList";
import RenderWikiPage from "./RenderWikiPage";
import useLoad from "./useLoad";
import { getRevision } from "./wikiData";

export type View = "diff" | "page" | "history";

export default function RevisionView(props: { subject: Subject, view: Store<View> }): JSX.Element {
    const { t } = useTranslation();
    const { wikiID, pageTitle, revisionID } = props.subject;
    const view = props.view.useValue();
    const { data: loaded, error } = useLoad(`${wikiID}:${revisionID}`, async () => ({ revision: await getRevision(wikiID, revisionID) }));

    const diff = () => {
        if (error) return <Alert severity="error">{error}</Alert>;
        if (!loaded) return <LinearProgress />;
        if (!loaded.revision) return <Alert severity="info">{t("page-viewer:diff.gone")}</Alert>;
        return <DiffView wikiID={wikiID} revision={loaded.revision} />;
    };

    return <Box sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
        <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 2, rowGap: 0.5, px: 2, py: 1, borderBottom: 1, borderColor: "divider" }}>
            <Typography variant="h6" component="h1" noWrap sx={{ flex: "1 1 12rem", minWidth: 0 }}>{pageTitle}</Typography>
            <ToggleButtonGroup exclusive size="small" value={view} aria-label={t("page-viewer:views.label")} onChange={(_, v) => { if (v) props.view.set(v); }}>
                {(["diff", "page", "history"] as const).map(v => <ToggleButton key={v} value={v}>{t(`page-viewer:views.${v}`)}</ToggleButton>)}
            </ToggleButtonGroup>
        </Box>
        <Box sx={{ flex: 1, minHeight: 0, overflow: "auto" }}>
            {view === "diff" && diff()}
            {view === "page" && <RenderWikiPage wikiID={wikiID} pageTitle={pageTitle} revisionID={revisionID} />}
            {view === "history" && <EditList wikiID={wikiID} pageTitle={pageTitle} highlight={revisionID} />}
        </Box>
    </Box>;
}
