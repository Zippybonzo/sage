import * as React from "react";
import { useTranslation } from "react-i18next";
import { AppBar, Box, ButtonBase, Chip, Divider, IconButton, Menu, MenuItem, Stack, Toolbar, Tooltip, Typography } from "@mui/material";
import { SyncProblem } from "@mui/icons-material";
import { contributionsTo, PatrolAction, SageWordmarkPrimaryContrasted, service, Subject, useNarrow, WorkspaceIcon } from "@sage/frontend";
import { hotkeyLabel } from "./hotkeys";
import { useWorkspaceHotkeys } from "./preferences";

interface PatrolAppBarProps {
    subject?: Subject;
    access: { rights: ReadonlySet<string> | null, error: string, retry(): void };
    onTogglePanel: () => void;
}

export function ActionButton(props: { action: PatrolAction, keys: string, subject?: Subject, rights: ReadonlySet<string> | null }): JSX.Element {
    const { action, keys, subject, rights } = props;
    const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
    const items = action.menu?.(subject, rights) ?? [];
    const hasMenu = items.length > 1;
    return <>
        <Tooltip title={keys ? `${action.label()} (${keys})` : action.label()}>
            <IconButton color="inherit" aria-label={action.label()} aria-haspopup={hasMenu ? "menu" : undefined}
                onClick={e => hasMenu ? setAnchor(e.currentTarget) : items.length === 1 ? items[0].run() : action.run(subject, rights)}>
                {action.icon}
            </IconButton>
        </Tooltip>
        {hasMenu && <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
            {items.map(item => <MenuItem key={item.label} onClick={() => { setAnchor(null); item.run(); }}>{item.label}</MenuItem>)}
        </Menu>}
    </>;
}

export default function PatrolAppBar(props: PatrolAppBarProps): JSX.Element {
    const { t } = useTranslation();
    const { subject, access } = props;
    const { current } = service("workspaces");
    const workspace = current.useValue();
    const hotkeys = useWorkspaceHotkeys();
    const narrow = useNarrow();

    return <AppBar position="static" enableColorOnDark>
        <Toolbar variant="dense">
            <Tooltip title={t("patrol:header.togglePanel")}>
                <ButtonBase onClick={props.onTogglePanel} aria-label={t("patrol:header.togglePanel")} sx={{ display: { xs: "none", md: "inline-flex" } }}>
                    <SageWordmarkPrimaryContrasted style={{ height: "32px", width: "auto" }} />
                </ButtonBase>
            </Tooltip>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ ml: { xs: 0, md: 3 }, minWidth: 0 }}>
                <WorkspaceIcon icon={workspace.workspaceConfig.icon} size={28} />
                <Typography noWrap>{workspace.workspaceName}</Typography>
                {workspace.workspaceConfig.practice && <Tooltip title={t("patrol:header.practiceHelp")}>
                    <Chip size="small" color="secondary" label={t("patrol:header.practice")} />
                </Tooltip>}
            </Stack>
            <Box sx={{ flex: 1 }} />

            {access.error && <Tooltip title={t("patrol:header.rightsError", { error: access.error })}>
                <IconButton color="inherit" onClick={access.retry} aria-label={t("patrol:header.rightsRetry")}><SyncProblem /></IconButton>
            </Tooltip>}
            {contributionsTo("patrol.action").filter(a => !a.hidden && a.visible(subject, access.rights) && (!narrow || a.group === "app")).map((action, i, shown) => <React.Fragment key={action.id}>
                {i > 0 && action.group !== shown[i - 1].group && <Divider orientation="vertical" flexItem sx={{ mx: 1, my: 1.5, borderColor: "currentColor", opacity: 0.3 }} />}
                <ActionButton action={action} keys={hotkeyLabel(action, hotkeys)} subject={subject} rights={access.rights} />
            </React.Fragment>)}
        </Toolbar>
    </AppBar>;
}
