import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Button, LinearProgress, List, ListItemButton, ListItemText, Typography } from "@mui/material";
import { can, service, Subject, track } from "@sage/frontend";
import { DateTime } from "luxon";

interface Entry {
    revid: number;
    title: string;
    user?: string;
    timestamp: string;
    comment?: string;
    sizediff?: number;
}

export default function EditList(props: { wikiID: string, pageTitle?: string, user?: string, highlight?: number }): JSX.Element {
    const { t, i18n } = useTranslation();
    const { wikiID, pageTitle, user, highlight } = props;
    const [entries, setEntries] = React.useState<Entry[]>([]);
    const [next, setNext] = React.useState<Record<string, string> | null>({});
    const [busy, setBusy] = React.useState(false);
    const [error, setError] = React.useState("");

    const load = async () => {
        setBusy(true);
        setError("");
        try {
            const data = await track(t("page-viewer:jobs.list", { of: pageTitle ?? user }), () => service("wikis").query(wikiID, {
                action: "query",
                ...(pageTitle
                    ? { prop: "revisions", titles: pageTitle, rvprop: "ids|timestamp|user|comment|size", rvlimit: "50" }
                    : { list: "usercontribs", ucuser: user, uclimit: "50", ucprop: "ids|title|timestamp|comment|sizediff" }),
                ...next,
            }));
            const found = pageTitle ? data.query.pages[0].revisions ?? [] : data.query.usercontribs;
            setEntries(current => [...current, ...found.map((e: any) => ({ title: pageTitle, ...e }))]);
            setNext(data.continue ?? null);
        } catch (e) {
            setError(e.message);
        }
        setBusy(false);
    };
    React.useEffect(() => { load(); }, []);

    const open = (e: Entry) => {
        const subject: Subject = { wikiID, pageTitle: e.title, revisionID: e.revid, user: e.user ?? user };
        service("pageViewer").openRevision(subject, { slot: "list" });
    };

    return <>
        <List dense>
            {entries.map(e => <ListItemButton key={e.revid} selected={e.revid === highlight} disabled={!can("pages.view")} onClick={() => open(e)}>
                <ListItemText
                    primary={<>{pageTitle ? e.user ?? t("page-viewer:hidden") : e.title}
                        {e.sizediff != null && <Typography component="span" variant="body2" sx={{ ml: 1, color: e.sizediff < 0 ? "error.main" : "success.main" }}>
                            {e.sizediff > 0 && "+"}{e.sizediff}
                        </Typography>}</>}
                    secondary={`${DateTime.fromISO(e.timestamp).setLocale(i18n.language).toLocaleString(DateTime.DATETIME_MED)} · ${e.comment || t("page-viewer:noSummary")}`} />
            </ListItemButton>)}
        </List>
        {busy && <LinearProgress />}
        {error && <Alert severity="error" sx={{ m: 1 }}>{error}</Alert>}
        {!busy && !error && entries.length === 0 && <Typography align="center" color="text.secondary" sx={{ p: 3 }}>{t("page-viewer:noEdits")}</Typography>}
        {next && !busy && <Button sx={{ m: 1 }} onClick={load}>{t("page-viewer:more")}</Button>}
    </>;
}
