import * as React from "react";
import { useTranslation } from "react-i18next";
import { Box, ButtonBase, Stack, Tooltip, Typography } from "@mui/material";
import { Extension, HourglassTop, Person, Workspaces } from "@mui/icons-material";
import { can, Shape, ShapeName, ShapeTone } from "@sage/frontend";
import LogList, { LogEntry } from "./LogList";
import { Empty, Loaded, Page, Panel } from "./parts";
import useAdmin from "./useAdmin";

interface Data {
    users: { total: number, online: number, waiting: number, suspended: number };
    workspaces: { total: number, active: number };
    extensions: { total: number, enabled: number };
    daily: { day: string, total: number }[];
    actions: { action: string, total: number }[];
    uptime: number;
}

function Figure(props: { shape: ShapeName, hover: ShapeName, tone: ShapeTone, icon: JSX.Element, value: number, label: string, detail: string, onClick?: () => void }): JSX.Element {
    const { i18n } = useTranslation();
    const content = <>
        <Shape shape={props.shape} hover={props.hover} size={64} tone={props.tone}>{props.icon}</Shape>
        <Box sx={{ minWidth: 0 }}>
            <Typography variant="h4" component="p" sx={{ lineHeight: 1.1 }}>{props.value.toLocaleString(i18n.language)}</Typography>
            <Typography variant="body2">{props.label}</Typography>
            <Typography variant="caption" color="text.secondary">{props.detail}</Typography>
        </Box>
    </>;
    const sx = { display: "flex", justifyContent: "flex-start", textAlign: "left", alignItems: "center", gap: 2, p: 2, borderRadius: "1.5rem", bgcolor: "background.paper" };
    return props.onClick ? <ButtonBase className="shape-hover" onClick={props.onClick} sx={{ ...sx, "&:hover": { bgcolor: "action.hover" } }}>{content}</ButtonBase> : <Box sx={sx}>{content}</Box>;
}

function Week({ daily }: { daily: Data["daily"] }): JSX.Element {
    const { t, i18n } = useTranslation();
    const days = Array.from({ length: 7 }, (_, i) => new Date(Date.now() - (6 - i) * 86400000));
    const totals = days.map(d => daily.find(x => x.day === d.toISOString().slice(0, 10))?.total ?? 0);
    const most = Math.max(...totals, 1);
    return <Box sx={{ display: "flex", alignItems: "flex-end", gap: 1, height: "9rem" }}>
        {days.map((day, i) => <Tooltip key={i} title={`${day.toLocaleDateString(i18n.language, { dateStyle: "medium" })}: ${t("admin:overview.actionCount", { count: totals[i] })}`}>
            <Box sx={{ flex: 1, height: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", gap: 0.5 }}>
                <Typography variant="caption">{totals[i]}</Typography>
                <Box sx={{ width: "100%", maxWidth: "3rem", minHeight: "0.5rem", height: `${totals[i] / most * 70}%`, borderRadius: "0.75rem", bgcolor: totals[i] > 0 ? "primary.main" : "action.hover" }} />
                <Typography variant="caption" color="text.secondary">{day.toLocaleDateString(i18n.language, { weekday: "short" })}</Typography>
            </Box>
        </Tooltip>)}
    </Box>;
}

export default function Overview({ open }: { open: (page: string, filter?: string) => void }): JSX.Element {
    const { t } = useTranslation();
    const { data, error } = useAdmin<Data>("overview");
    const showLog = can("log.view");

    return <Loaded data={data} error={error}>{d => <Stack spacing={2}>
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "repeat(auto-fit, minmax(15rem, 1fr))" }}>
            <Figure shape="cookie9" hover="sunny" tone="primary" icon={<Person />} value={d.users.total} label={t("admin:overview.users")}
                detail={t("admin:overview.online", { count: d.users.online })} onClick={can("users.view") ? () => open("users") : undefined} />
            <Figure shape="sunny" hover="cookie4" tone="tertiary" icon={<HourglassTop />} value={d.users.waiting} label={t("admin:overview.waiting")}
                detail={t("admin:overview.suspended", { count: d.users.suspended })} onClick={can("users.manage") ? () => open("requests") : undefined} />
            <Figure shape="clover" hover="flower" tone="secondary" icon={<Workspaces />} value={d.workspaces.total} label={t("admin:overview.workspaces")}
                detail={t("admin:overview.active", { count: d.workspaces.active })} onClick={can("workspaces.manage") ? () => open("workspaces") : undefined} />
            <Figure shape="cookie4" hover="diamond" tone="primary" icon={<Extension />} value={d.extensions.enabled} label={t("admin:overview.extensions")}
                detail={t("admin:overview.installed", { count: d.extensions.total })} onClick={() => open("extensions")} />
        </Box>
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", md: "3fr 2fr" } }}>
            <Panel title={t("admin:overview.week")}><Week daily={d.daily} /></Panel>
            <Panel title={t("admin:overview.kinds")}>
                {d.actions.length === 0 ? <Empty text={t("admin:overview.quiet")} /> : [...d.actions].sort((a, b) => b.total - a.total).slice(0, 6).map(a =>
                    <Box key={a.action} sx={{ display: "flex", py: 0.5 }}>
                        <Typography variant="body2" sx={{ flex: 1 }}>{t(`admin:wikiActions.${a.action}`, { defaultValue: a.action })}</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>{a.total}</Typography>
                    </Box>)}
            </Panel>
        </Box>
        {showLog && <RecentLog />}
        <Typography variant="caption" color="text.secondary">{t("admin:overview.uptime", { hours: Math.floor(d.uptime / 3600), minutes: Math.floor(d.uptime / 60) % 60 })}</Typography>
    </Stack>}</Loaded>;
}

function RecentLog(): JSX.Element {
    const { t } = useTranslation();
    const { data, error } = useAdmin<Page<LogEntry>>("log");
    return <Panel title={t("admin:overview.recent")}><Loaded data={data} error={error}>{log =>
        log.rows.length === 0 ? <Empty text={t("admin:nothing")} /> : <LogList entries={log.rows.slice(0, 5)} />}</Loaded></Panel>;
}
