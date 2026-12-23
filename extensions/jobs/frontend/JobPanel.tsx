import * as React from "react";
import { useTranslation } from "react-i18next";
import { Box, Button, Chip, CircularProgress, IconButton, List, ListItem, ListItemIcon, ListItemText, Tab, Tabs, Tooltip, Typography } from "@mui/material";
import { Cancel, CheckCircle, Close, Error as ErrorIcon, HourglassEmpty, Replay } from "@mui/icons-material";
import { api, JobStatus, service } from "@sage/frontend";
import { DateTime } from "luxon";
import { background, cancel, clearBackground, clearFinished, jobs, retry } from "./queue";

export const STATUSES: JobStatus[] = ["pending", "running", "done", "failed"];

const ICONS: Record<JobStatus, JSX.Element> = {
    pending: <HourglassEmpty color="disabled" />,
    running: <CircularProgress size={20} />,
    done: <CheckCircle color="success" />,
    failed: <ErrorIcon color="error" />,
    cancelled: <Cancel color="disabled" />,
};

interface Activity {
    action: string;
    wikiID: string;
    target: string;
    revisionID?: number;
    userID: string;
    username: string;
    date: string;
}

function TeamActivity(): JSX.Element {
    const { t, i18n } = useTranslation();
    const { current, on } = service("workspaces");
    const workspaceID = current.useValue().sageWorkspaceID;
    const [entries, setEntries] = React.useState<Activity[]>([]);
    const [error, setError] = React.useState("");

    React.useEffect(() => {
        api("workspaces").get<Activity[]>("activity", { workspaceID }).then(setEntries).catch(e => setError(e.message));
        return on("activity", entry => setEntries(list => [entry, ...list].slice(0, 100)));
    }, [workspaceID]);

    if (error) return <Typography color="error" sx={{ p: 2 }}>{error}</Typography>;
    if (entries.length === 0) return <Typography color="text.secondary" sx={{ p: 2 }}>{t("jobs:team.empty")}</Typography>;
    return <List dense>
        {entries.map((e, i) => <ListItem key={`${e.date}:${i}`}>
            <ListItemText
                primary={<>
                    <Button size="small" sx={{ textTransform: "none", minWidth: 0, p: 0, verticalAlign: "baseline" }} onClick={() => service("profiles").open(e.userID)}>
                        {e.username.replace(/^[^:]+:/, "")}
                    </Button> {t(`jobs:team.did.${e.action}`, { target: e.target, defaultValue: `${e.action} ${e.target}` })}
                </>}
                secondary={`${service("wikis").label(e.wikiID)} · ${DateTime.fromISO(new Date(e.date).toISOString()).setLocale(i18n.language).toRelative()}`} />
        </ListItem>)}
    </List>;
}

function BackgroundList(): JSX.Element {
    const { t } = useTranslation();
    const list = background.useValue();
    if (list.length === 0) return <Typography color="text.secondary" sx={{ p: 2 }}>{t("jobs:background.empty")}</Typography>;
    return <List dense>
        {list.map(job => <ListItem key={job.id}>
            <ListItemIcon sx={{ minWidth: "2.5rem" }}>{ICONS[job.status]}</ListItemIcon>
            <ListItemText primary={job.title} secondary={job.message ?? job.created.toLocaleTimeString()} />
        </ListItem>)}
    </List>;
}

export default function JobPanel(props: { filter: string, onFilter: (filter: string) => void }): JSX.Element {
    const { t } = useTranslation();
    const list = jobs.useValue();
    const { filter, onFilter } = props;
    const shown = filter === "all" ? list : list.filter(j => j.status === filter);

    return <Box sx={{ height: "16rem", display: "flex", flexDirection: "column", borderTop: 1, borderColor: "divider" }}>
        <Box sx={{ display: "flex", alignItems: "center", borderBottom: 1, borderColor: "divider", pr: 1 }}>
            <Tabs value={filter} onChange={(_, v) => onFilter(v)} variant="scrollable" sx={{ flex: 1 }}>
                {["all", ...STATUSES].map(s => <Tab key={s} value={s} label={t(`jobs:status.${s}`)} />)}
                <Tab value="background" label={t("jobs:background.title")} />
                <Tab value="team" label={t("jobs:team.title")} />
            </Tabs>
            {filter !== "team" && <Button size="small" disabled={filter !== "background" && list.length === 0} onClick={filter === "background" ? clearBackground : clearFinished}>{t("jobs:clear")}</Button>}
        </Box>
        <Box sx={{ flex: 1, overflowY: "auto" }}>
            {filter === "team" ? <TeamActivity /> : filter === "background" ? <BackgroundList /> : <List dense>
                {shown.length === 0 && <Typography color="text.secondary" sx={{ p: 2 }}>{t("jobs:empty")}</Typography>}
                {shown.map(job => <ListItem key={job.id} secondaryAction={<>
                    {(job.status === "failed" || job.status === "cancelled") && <Tooltip title={t("jobs:retry")}>
                        <IconButton onClick={() => retry(job.id)}><Replay fontSize="small" /></IconButton>
                    </Tooltip>}
                    {job.status === "pending" && <Tooltip title={t("jobs:cancel")}>
                        <IconButton onClick={() => cancel(job.id)}><Close fontSize="small" /></IconButton>
                    </Tooltip>}
                </>}>
                    <ListItemIcon sx={{ minWidth: "2.5rem" }}>{ICONS[job.status]}</ListItemIcon>
                    <ListItemText primary={job.title} secondary={job.message ?? job.created.toLocaleTimeString()} />
                    {job.status === "cancelled" && <Chip size="small" label={t("jobs:status.cancelled")} />}
                </ListItem>)}
            </List>}
        </Box>
    </Box>;
}
