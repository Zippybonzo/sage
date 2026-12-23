import * as React from "react";
import { useTranslation } from "react-i18next";
import { Badge, Box, Button, IconButton, Stack, Tooltip, Typography } from "@mui/material";
import { ExitToApp, ExpandLess, ExpandMore, Group, Settings } from "@mui/icons-material";
import { DateTime } from "luxon";
import { currentUser, LocalisedButtons, navigate, SageUI, service, useNarrow } from "@sage/frontend";
import JobPanel, { STATUSES } from "./JobPanel";
import { background, isBusy, jobs } from "./queue";

function Clock(): JSX.Element {
    const { t } = useTranslation();
    const [now, setNow] = React.useState(DateTime.utc());
    React.useEffect(() => {
        const interval = setInterval(() => setNow(DateTime.utc()), 1000);
        return () => clearInterval(interval);
    }, []);
    return <Tooltip title={`${t("jobs:currentTimeUTC")}: ${now.toLocaleString(DateTime.DATE_FULL)}`}>
        <Typography variant="body2" color="text.secondary" sx={{ fontVariantNumeric: "tabular-nums" }}>{now.toFormat("HH:mm:ss")} UTC</Typography>
    </Tooltip>;
}

function BackgroundButton({ onClick }: { onClick: () => void }): JSX.Element {
    const { t } = useTranslation();
    const list = background.useValue();
    const narrow = useNarrow();
    if (list.length === 0) return null;
    const running = list.filter(j => j.status === "running").length;
    return <Button size="small" color="inherit" sx={{ textTransform: "none", color: "text.secondary" }} onClick={onClick}>
        {running > 0 && !narrow ? t("jobs:background.running", { count: running }) : running > 0 ? `${t("jobs:background.title")}: ${running}` : t("jobs:background.title")}
    </Button>;
}

export default function StatusBar(): JSX.Element {
    const { t } = useTranslation();
    const online = service("workspaces").online.useValue();
    const list = jobs.useValue();
    const narrow = useNarrow();
    const [open, setOpen] = React.useState(false);
    const [filter, setFilter] = React.useState("all");

    React.useEffect(() => {
        const warn = (e: BeforeUnloadEvent) => { if (isBusy()) e.preventDefault(); };
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, []);

    const exit = async () => {
        const lB = LocalisedButtons();
        if (isBusy()) {
            const answer = await SageUI.showAlertBox(t("jobs:exitWorkspaceConfirm"), t("jobs:exitWorkspaceConfirmTitle"), [lB.NO, lB.YES]);
            if (answer !== lB.YES) return;
        }
        navigate("");
    };

    const show = (next: string) => {
        setOpen(!open || filter !== next);
        setFilter(next);
    };

    return <Box sx={{ flexShrink: 0 }}>
        {open && <JobPanel filter={filter} onFilter={setFilter} />}
        <Box sx={{ minHeight: "2.5rem", display: "flex", alignItems: "center", px: 1, pb: "env(safe-area-inset-bottom)" }}>
            <Stack direction="row" spacing={0.5} alignItems="center" sx={{ flex: 1, minWidth: 0, overflowX: "auto", scrollbarWidth: "none", whiteSpace: "nowrap", "& > *": { flexShrink: 0 } }}>
                <Tooltip title={t(open ? "jobs:jobs.lessInfo" : "jobs:jobs.moreInfo")}>
                    <IconButton size="small" aria-expanded={open} aria-label={t("jobs:jobs.status")} onClick={() => setOpen(!open)}>
                        {open ? <ExpandMore /> : <ExpandLess />}
                    </IconButton>
                </Tooltip>
                {list.length === 0 && <Typography variant="body2" color="text.secondary">{t("jobs:jobs.none")}</Typography>}
                {STATUSES.map(status => {
                    const count = list.filter(j => j.status === status).length;
                    if (count === 0) return null;
                    return <Button key={status} size="small" onClick={() => show(status)} color={status === "failed" ? "error" : "inherit"} sx={{ textTransform: "none" }}>
                        {t(`jobs:status.${status}`)}: {count}
                    </Button>;
                })}
                <BackgroundButton onClick={() => show("background")} />
            </Stack>
            <Stack direction="row" spacing={1.5} alignItems="center">
                <Tooltip title={t("jobs:online", { count: online.length })}>
                    <IconButton size="small" onClick={() => service("patrol").openSettings("members")}>
                        <Badge badgeContent={online.length} color="success"><Group fontSize="small" /></Badge>
                    </IconButton>
                </Tooltip>
                {!narrow && <Button size="small" color="inherit" sx={{ textTransform: "none" }} onClick={() => service("profiles").open(currentUser().userID)}>
                    {currentUser().username.split(":")[1]}
                </Button>}
                {!narrow && <Clock />}
                <Tooltip title={t("jobs:workspaceSettings")}>
                    <IconButton size="small" onClick={() => service("patrol").openSettings()}><Settings fontSize="small" /></IconButton>
                </Tooltip>
                <Tooltip title={t("jobs:exitWorkspace")}>
                    <IconButton size="small" onClick={exit}><ExitToApp fontSize="small" /></IconButton>
                </Tooltip>
            </Stack>
        </Box>
    </Box>;
}
