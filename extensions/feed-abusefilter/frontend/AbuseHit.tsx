import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Box, Button, LinearProgress, Stack, Typography } from "@mui/material";
import { OpenInNew } from "@mui/icons-material";
import { can, findService, service } from "@sage/frontend";

interface Hit {
    filter?: string;
    user: string;
    title: string;
    action: string;
    result: string;
    timestamp: string;
    revid?: number; // When the edit was saved
    details?: Record<string, unknown>;
}

const asLines = (value: unknown): string[] => (Array.isArray(value) ? value : String(value ?? "").split("\n")).filter(Boolean).map(String);

export default function AbuseHit(props: { wikiID: string, logID: number, filter: string, url: string }): JSX.Element {
    const { t } = useTranslation();
    const [hit, setHit] = React.useState<Hit | null>(null);
    const [error, setError] = React.useState("");

    React.useEffect(() => {
        service("wikis").query(props.wikiID, {
            action: "query", list: "abuselog", afllogid: String(props.logID), aflprop: "ids|filter|user|title|action|result|timestamp|details|revid",
        }).then(({ query }) => {
            if (query.abuselog.length === 0) throw new Error(t("feed-abusefilter:private"));
            setHit(query.abuselog[0]);
        }).catch(e => setError(e.message));
    }, []);

    const lines = (label: string, value: unknown, colour: string) => asLines(value).length > 0 && <Box>
        <Typography variant="subtitle2">{label}</Typography>
        <Box component="pre" sx={{ m: 0, p: 1, borderLeft: 3, borderColor: colour, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{asLines(value).join("\n")}</Box>
    </Box>;

    return <Stack spacing={2} sx={{ p: 2 }}>
        <Box><Button startIcon={<OpenInNew />} href={props.url} target="_blank" rel="noreferrer">{t("feed-abusefilter:open")}</Button>
            {hit?.revid && can("pages.view") && <Button onClick={() => findService("pageViewer")?.openRevision({ wikiID: props.wikiID, pageTitle: hit.title, revisionID: hit.revid, user: hit.user })}>
                {t("feed-abusefilter:diff")}
            </Button>}</Box>
        {error && <Alert severity="warning">{error}</Alert>}
        {!hit && !error && <LinearProgress />}
        {hit && <>
            <Typography variant="h6">{hit.filter ? t("feed-abusefilter:hit", { filter: props.filter, name: hit.filter }) : t("feed-abusefilter:tab", { filter: props.filter })}</Typography>
            <Typography>{t("feed-abusefilter:did", { user: hit.user, action: hit.action, title: hit.title })}</Typography>
            <Alert severity={hit.result ? "info" : "warning"}>{hit.result ? t("feed-abusefilter:result", { result: hit.result }) : t("feed-abusefilter:saved")}</Alert>
            {hit.details?.summary && <Typography sx={{ fontStyle: "italic" }}>{String(hit.details.summary)}</Typography>}
            {lines(t("feed-abusefilter:removed"), hit.details?.removed_lines, "error.main")}
            {lines(t("feed-abusefilter:added"), hit.details?.added_lines, "success.main")}
        </>}
    </Stack>;
}
