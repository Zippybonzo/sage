import * as React from "react";
import { useTranslation } from "react-i18next";
import { Box, Button, IconButton, Tooltip, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import { Close, Replay } from "@mui/icons-material";
import { keyframes } from "@emotion/react";
import { Job, JobStep, service } from "@sage/frontend";
import { cancel, hide, jobs, retry } from "./queue";

const MOST = 4;
const LEAVE = 220;
const HANDOVER = 800;
const STAYS: Partial<Record<Job["status"], number>> = { done: 3000, cancelled: 1800, failed: 9000 };
const PROGRESS: Record<JobStep, number> = { sending: 0.15, checking: 0.4, saving: 0.75 };

const arrive = keyframes({ from: { opacity: 0, transform: "translateY(1rem) scale(0.96)" } });
const drain = keyframes({ from: { transform: "scaleX(1)" }, to: { transform: "scaleX(0)" } });

function useSeconds(until: number | undefined): number {
    const left = () => until ? Math.max(1, Math.ceil((until - Date.now()) / 1000)) : 0;
    const [seconds, setSeconds] = React.useState(left);
    React.useEffect(() => {
        setSeconds(left());
        if (!until) return undefined;
        const timer = setInterval(() => setSeconds(left()), 200);
        return () => clearInterval(timer);
    }, [until]);
    return seconds;
}

const fillOf = (job: Job, finished: boolean): number => {
    if (job.status === "failed" || finished) return 1;
    if (job.status === "cancelled") return 0;
    const [from, to] = job.part ?? [0, 1];
    if (job.status === "done") return to;
    return job.status === "running" ? from + (to - from) * PROGRESS[job.step ?? "sending"] : from;
};

function Fill({ job, finished }: { job: Job, finished: boolean }): JSX.Element {
    const { startsAt, delay, status } = job;
    const base = { position: "absolute", inset: 0, transformOrigin: "left" } as const;
    if (startsAt) {
        return <Box aria-hidden style={{ animationDelay: `${startsAt - delay - Date.now()}ms`, animationDuration: `${delay}ms` }}
            sx={{ ...base, bgcolor: theme => alpha(theme.palette.m3.tertiary, 0.3), animation: `${drain} linear both` }} />;
    }
    const fill = fillOf(job, finished);
    return <Box role="progressbar" aria-label={job.title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(fill * 100)} style={{ transform: `scaleX(${fill})` }}
        sx={{ ...base, bgcolor: theme => alpha(theme.palette[status === "failed" ? "error" : "primary"].main, 0.35), transition: "transform 500ms cubic-bezier(0.34, 0.8, 0.34, 1), background-color 200ms" }} />;
}

function Toast({ job, leaving, hotkey }: { job: Job, leaving: boolean, hotkey: string }): JSX.Element {
    const { t } = useTranslation();
    const [hovered, setHovered] = React.useState(false);
    const [settled, setSettled] = React.useState<number | null>(null);
    const seconds = useSeconds(job.startsAt);
    const { id, status, message, title, stage = title } = job;
    const finished = status === "done" && (!job.quiet || settled === id);

    React.useEffect(() => {
        if (status !== "done" || !job.quiet) return undefined;
        const timer = setTimeout(() => setSettled(id), HANDOVER);
        return () => clearTimeout(timer);
    }, [id, status]);
    React.useEffect(() => {
        const stays = status === "done" && !finished ? undefined : STAYS[status];
        if (!stays || hovered || leaving) return undefined;
        const timer = setTimeout(() => hide(id), stays);
        return () => clearTimeout(timer);
    }, [id, status, finished, hovered, leaving]);

    const text = finished ? t("jobs:toasts.done")
        : status === "failed" ? t("jobs:toasts.failed")
            : status === "cancelled" ? t("jobs:toasts.cancelled")
                : job.startsAt ? t("jobs:toasts.waiting", { stage, count: seconds }) : stage;
    const about = status === "failed" || finished ? message ?? title : title;

    return <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gridTemplateRows: leaving ? "0fr" : "1fr", opacity: leaving ? 0 : 1, transition: `grid-template-rows ${LEAVE}ms ease, opacity ${LEAVE}ms ease` }}>
        <Box sx={{ minHeight: 0, overflow: leaving ? "hidden" : "visible" }}>
            <Box onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} sx={{
                position: "relative", overflow: "hidden", pointerEvents: leaving ? "none" : "auto", mt: 1, borderRadius: "1.25rem", bgcolor: "m3.surfaceContainerHigh", color: "text.primary", boxShadow: 4,
                "@media (prefers-reduced-motion: no-preference)": { animation: `${arrive} 380ms cubic-bezier(0.34, 1.4, 0.4, 1)` },
            }}>
                <Fill job={job} finished={finished} />
                <Box sx={{ position: "relative", display: "flex", alignItems: "center", gap: 1.5, minHeight: "4rem", pl: 2.5, pr: 1.5, py: 1.25 }}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography role="status" sx={{ fontWeight: 600, lineHeight: 1.3, fontVariantNumeric: "tabular-nums" }}>{text}</Typography>
                        {about !== text && <Typography variant="caption" component="p" role={status === "failed" ? "alert" : undefined} noWrap={status !== "failed"} title={about}
                            sx={{ opacity: 0.8, overflowWrap: "anywhere" }}>{about}</Typography>}
                    </Box>
                    {status === "pending" && <Button size="small" variant="contained" color="secondary" onClick={() => cancel(id)} sx={{ flexShrink: 0, gap: 0.75 }}>
                        {t("jobs:toasts.undo")}
                        {hotkey && <Box component="kbd" sx={{ font: "inherit", fontSize: "0.7rem", px: 0.75, borderRadius: 1, border: 1, borderColor: "currentcolor", opacity: 0.75, "@media (hover: none)": { display: "none" } }}>{hotkey}</Box>}
                    </Button>}
                    {status === "failed" && <Box sx={{ display: "flex", flexShrink: 0 }}>
                        <Tooltip title={t("jobs:toasts.retry")}><IconButton size="small" color="inherit" onClick={() => retry(id)}><Replay fontSize="small" /></IconButton></Tooltip>
                        <Tooltip title={t("jobs:toasts.dismiss")}><IconButton size="small" color="inherit" onClick={() => hide(id)}><Close fontSize="small" /></IconButton></Tooltip>
                    </Box>}
                </Box>
            </Box>
        </Box>
    </Box>;
}

const slotOf = (job: Job): string => job.slot ?? String(job.id);

function newestInSlot(list: Job[]): Job[] {
    const taken = new Set<string>();
    return list.filter(job => !taken.has(slotOf(job)) && taken.add(slotOf(job)));
}

function useLeaving(shown: Job[], place: Map<string, number>): { job: Job, leaving: boolean }[] {
    const [kept, setKept] = React.useState<Job[]>([]);
    const last = React.useRef<Job[]>([]);
    const mounted = React.useRef(true);
    const here = new Set(shown.map(slotOf));
    const gone = last.current.filter(job => !here.has(slotOf(job)));

    React.useEffect(() => {
        last.current = shown;
        if (gone.length === 0) return;
        setKept(list => [...list, ...gone]);
        setTimeout(() => { if (mounted.current) setKept(list => list.filter(job => !gone.includes(job))); }, LEAVE);
    });
    React.useEffect(() => () => { mounted.current = false; }, []);

    const old = new Map([...kept, ...gone].filter(job => !here.has(slotOf(job))).map(job => [slotOf(job), job]));
    return [...shown.map(job => ({ job, leaving: false })), ...[...old.values()].map(job => ({ job, leaving: true }))].sort((a, b) => place.get(slotOf(a.job)) - place.get(slotOf(b.job)));
}

export default function ActionToasts(): JSX.Element {
    const { t } = useTranslation();
    const all = jobs.useValue();
    const list = newestInSlot(all).filter(job => !job.hidden);
    const place = new Map(all.map(job => [slotOf(job), job.id]));
    const hotkey = service("patrol").useHotkey("job.cancel");
    const toasts = useLeaving(list.slice(0, MOST), place);
    const more = list.length - MOST;
    const next = list.find(job => job.status === "pending" && job.startsAt)?.id;

    return <Box component="section" aria-label={t("jobs:toasts.label")} sx={{
        position: "absolute", right: "1rem", bottom: "1rem", zIndex: 5, width: "min(20rem, calc(100% - 2rem))", pointerEvents: "none",
        display: "flex", flexDirection: "column",
    }}>
        {more > 0 && <Typography variant="caption" sx={{
            alignSelf: "flex-end", px: 1.5, py: 0.5, borderRadius: 9999, bgcolor: "m3.secondaryContainer", color: "m3.onSecondaryContainer", fontWeight: 600, boxShadow: 2,
        }}>{t("jobs:toasts.more", { count: more })}</Typography>}
        {toasts.map(({ job, leaving }) => <Toast key={slotOf(job)} job={job} leaving={leaving} hotkey={job.id === next ? hotkey : ""} />)}
    </Box>;
}
