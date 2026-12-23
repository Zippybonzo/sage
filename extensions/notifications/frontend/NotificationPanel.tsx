import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Box, Button, ButtonBase, CircularProgress, Divider, Drawer, IconButton, Link, Stack, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from "@mui/material";
import { Close, DoneAll, MarkEmailRead, MarkEmailUnread, Refresh, Settings } from "@mui/icons-material";
import { DateTime } from "luxon";
import { LocalisedButtons, SageUI, service, usePreferences } from "@sage/frontend";
import { keyOf, WikiNotification } from "../shared";
import { follow, isOn, isOpen, list, mark, markAll, open, plain, problem, refresh } from "./store";

function Entry({ notification: n }: { notification: WikiNotification }): JSX.Element {
    const { t, i18n } = useTranslation();
    const label = t(n.isRead ? "notifications:markUnread" : "notifications:markRead");
    return <Box component="li" sx={{ display: "flex", alignItems: "flex-start", borderRadius: "1rem", bgcolor: n.isRead ? undefined : "action.selected" }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
            <ButtonBase onClick={() => open(n)} disabled={!n.url} sx={{ display: "block", width: "100%", textAlign: "left", borderRadius: "1rem", px: 2, py: 1.5, "&:hover, &.Mui-focusVisible": { bgcolor: "action.hover" } }}>
                <Typography variant="body2" sx={{ fontWeight: n.isRead ? 400 : 600, overflowWrap: "anywhere" }}>{plain(n.header)}</Typography>
                {n.body && <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: "anywhere" }}>{plain(n.body)}</Typography>}
                <Typography variant="caption" color="text.secondary">
                    {service("wikis").label(n.wikiID)} · {DateTime.fromISO(n.date).setLocale(i18n.language).toRelative()}
                </Typography>
            </ButtonBase>
            {n.links.length > 0 && <Stack direction="row" sx={{ px: 2, pb: 1.5, columnGap: 2, flexWrap: "wrap" }}>
                {n.links.map(l => <Link key={l.url} variant="caption" href={l.url} target="_blank" rel="noreferrer">{plain(l.label)}</Link>)}
            </Stack>}
        </Box>
        <Tooltip title={label}>
            <IconButton size="small" aria-label={label} sx={{ m: 1 }} onClick={() => mark(n, !n.isRead)}>
                {n.isRead ? <MarkEmailUnread fontSize="small" /> : <MarkEmailRead fontSize="small" />}
            </IconButton>
        </Tooltip>
    </Box>;
}

export default function NotificationPanel(): JSX.Element {
    const { t } = useTranslation();
    const opened = isOpen.useValue();
    const found = list.useValue();
    const error = problem.useValue();
    usePreferences();
    const on = isOn();
    const [showing, setShowing] = React.useState<"all" | "unread">("all");
    const [busy, setBusy] = React.useState(false);

    React.useEffect(() => on ? follow() : undefined, [on]);

    const close = () => isOpen.set(false);
    const reload = async () => {
        setBusy(true);
        await refresh();
        setBusy(false);
    };
    const shown = (found?.items ?? []).filter(n => showing === "all" || !n.isRead);

    return <Drawer anchor="right" open={opened} onClose={close} PaperProps={{ role: "dialog", sx: { width: "min(26rem, 100vw)" }, "aria-label": t("notifications:title") }}>
        <Stack direction="row" alignItems="center" sx={{ pl: 3, pr: 1, py: 1.5 }}>
            <Typography variant="h6" component="h2" sx={{ flex: 1 }}>{t("notifications:title")}</Typography>
            <Tooltip title={t("notifications:refresh")}><span><IconButton aria-label={t("notifications:refresh")} disabled={busy} onClick={reload}><Refresh /></IconButton></span></Tooltip>
            <Tooltip title={t("notifications:settings")}>
                <IconButton aria-label={t("notifications:settings")} onClick={() => { close(); SageUI.openPreferences("notifications"); }}><Settings /></IconButton>
            </Tooltip>
            <IconButton aria-label={LocalisedButtons().CLOSE} onClick={close}><Close /></IconButton>
        </Stack>
        {found?.allowed && <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 3, pb: 1.5 }}>
            <ToggleButtonGroup exclusive size="small" value={showing} aria-label={t("notifications:show")} onChange={(_, value) => { if (value) setShowing(value); }}>
                <ToggleButton value="all">{t("notifications:all")}</ToggleButton>
                <ToggleButton value="unread">{t("notifications:unread", { count: found.unread })}</ToggleButton>
            </ToggleButtonGroup>
            <Button size="small" startIcon={<DoneAll />} disabled={found.unread === 0} onClick={() => markAll()}>{t("notifications:markAll")}</Button>
        </Stack>}
        <Divider />
        <Box sx={{ flex: 1, overflowY: "auto", py: 1 }}>
            {error && <Alert severity="warning" sx={{ m: 1 }}>{t("notifications:failed", { error })}</Alert>}
            {found?.failed.length > 0 && <Alert severity="info" sx={{ m: 1 }}>{t("notifications:someFailed", { wikis: found.failed.map(w => service("wikis").label(w)).join(", ") })}</Alert>}
            {found?.allowed === false && <Alert severity="info" sx={{ m: 1 }}>
                <Typography variant="body2" sx={{ mb: 1 }}>{t("notifications:notAllowed")}</Typography>
                <Link variant="body2" href="https://meta.wikimedia.org/wiki/Special:Notifications" target="_blank" rel="noreferrer">{t("notifications:onWiki")}</Link>
            </Alert>}
            {!found && !error && <Box sx={{ textAlign: "center", p: 4 }}><CircularProgress size={28} /></Box>}
            {found?.allowed && shown.length === 0 && <Typography align="center" color="text.secondary" sx={{ p: 4 }}>
                {t(showing === "unread" ? "notifications:nothingUnread" : "notifications:empty")}
            </Typography>}
            <Stack component="ul" spacing={0.5} sx={{ listStyle: "none", m: 0, px: 1, py: 0 }}>
                {shown.map(n => <Entry key={keyOf(n)} notification={n} />)}
            </Stack>
        </Box>
    </Drawer>;
}
