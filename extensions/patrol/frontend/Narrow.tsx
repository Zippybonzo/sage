import * as React from "react";
import { useTranslation } from "react-i18next";
import { Box, Drawer, IconButton, List, ListItemButton, ListItemIcon, ListItemText, ListSubheader, Tab, Tabs } from "@mui/material";
import { MoreHoriz } from "@mui/icons-material";
import { contributionsTo, PatrolAction, Subject } from "@sage/frontend";
import { ActionButton } from "./PatrolAppBar";
import { Pane, paneStore } from "./tabs";

export function PaneSwitch(props: { pane: Pane, hasPanel: boolean, hasDetails: boolean }): JSX.Element {
    const { t } = useTranslation();
    return <Tabs value={props.pane} variant="fullWidth" aria-label={t("patrol:panes.label")} onChange={(_, pane) => paneStore.set(pane)} sx={{ flexShrink: 0 }}>
        {props.hasPanel && <Tab value="panel" label={t("patrol:panes.panel")} />}
        <Tab value="main" label={t("patrol:panes.main")} />
        <Tab value="details" label={t("patrol:panes.details")} disabled={!props.hasDetails} />
    </Tabs>;
}

const FIRST = 6;

export function ActionBar({ subject, rights }: { subject?: Subject, rights: ReadonlySet<string> | null }): JSX.Element {
    const { t } = useTranslation();
    const [open, setOpen] = React.useState(false);
    const actions = contributionsTo("patrol.action").filter(a => !a.hidden && a.group !== "app" && a.visible(subject, rights));
    if (actions.length === 0) return null;
    const all = actions.length <= FIRST + 1;

    const pick = (run: () => void) => {
        setOpen(false);
        run();
    };
    const row = (action: PatrolAction) => {
        const items = action.menu?.(subject, rights) ?? [];
        if (items.length < 2) return <ListItemButton key={action.id} onClick={() => pick(items[0]?.run ?? (() => action.run(subject, rights)))}>
            <ListItemIcon>{action.icon}</ListItemIcon>
            <ListItemText primary={action.label()} />
        </ListItemButton>;
        return <React.Fragment key={action.id}>
            <ListSubheader disableSticky>{action.label()}</ListSubheader>
            {items.map(item => <ListItemButton key={item.label} onClick={() => pick(item.run)}>
                <ListItemIcon>{action.icon}</ListItemIcon>
                <ListItemText primary={item.label} />
            </ListItemButton>)}
        </React.Fragment>;
    };

    return <Box role="toolbar" aria-label={t("patrol:panes.actions")} sx={{ flexShrink: 0, display: "flex", justifyContent: "space-around", px: 1, pt: 1 }}>
        {actions.slice(0, all ? undefined : FIRST).map(action => <ActionButton key={action.id} action={action} keys="" subject={subject} rights={rights} />)}
        {!all && <IconButton color="inherit" aria-label={t("patrol:panes.more")} aria-haspopup="menu" onClick={() => setOpen(true)}><MoreHoriz /></IconButton>}
        <Drawer anchor="bottom" open={open} onClose={() => setOpen(false)} PaperProps={{ role: "dialog", sx: { maxHeight: "80vh", borderRadius: "1.5rem 1.5rem 0 0" }, "aria-label": t("patrol:panes.more") }}>
            <List>{actions.slice(FIRST).map(row)}</List>
        </Drawer>
    </Box>;
}
