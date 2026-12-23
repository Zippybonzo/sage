import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Box, Button, IconButton, List, ListItem, ListItemIcon, ListItemText, Stack, Tooltip, Typography } from "@mui/material";
import { Clear, Replay } from "@mui/icons-material";
import { contributionsTo, PatrolAction, SageUI, service } from "@sage/frontend";
import { hotkeyLabel, Hotkeys, hotkeysOf, keysOf } from "./hotkeys";
import { useUsualHotkeys } from "./preferences";

const NONE: Hotkeys = {};

export default function HotkeySettings(): JSX.Element {
    const { t } = useTranslation();
    const { useSetting, setUserSetting } = service("workspaces");
    const custom = useSetting<Hotkeys>("hotkeys", NONE);
    const usual = useUsualHotkeys();
    return <Stack spacing={2}>
        <Typography>{t("patrol:hotkeys.description")}</Typography>
        <HotkeyEditor custom={custom} usual={usual} onSave={hotkeys => setUserSetting("hotkeys", hotkeys)
            .catch(e => SageUI.showSnackbar(e.message, { variant: "error" }))} />
    </Stack>;
}

export function HotkeyEditor({ custom, usual = NONE, onSave }: { custom: Hotkeys, usual?: Hotkeys, onSave: (hotkeys: Hotkeys | null) => void }): JSX.Element {
    const { t } = useTranslation();
    const all = { ...usual, ...custom };
    const rights = service("wikis").useAllRights();
    const [recording, setRecording] = React.useState<string | null>(null);
    const actions = contributionsTo("patrol.action").filter(a => a.hotkey !== undefined && (!a.possible || (rights && a.possible(rights))));

    const record = (action: PatrolAction, event: React.KeyboardEvent) => {
        if (recording !== action.id) return;
        if (event.key === "Tab") return setRecording(null);
        event.preventDefault();
        event.stopPropagation();
        const keys = keysOf(event);
        if (!keys) return;
        setRecording(null);
        if (keys === "escape") return;
        const clash = actions.find(a => a.id !== action.id && hotkeysOf(a, all).includes(keys));
        if (clash) return SageUI.showSnackbar(t("patrol:hotkeys.clash", { keys, action: clash.label() }), { variant: "warning" });
        onSave({ ...custom, [action.id]: keys });
    };

    return <Stack spacing={2}>
        <List dense>
            {actions.map(action => {
                const keys = hotkeyLabel(action, all);
                return <ListItem key={action.id} disableGutters sx={{ gap: 0.5 }}>
                    <ListItemIcon sx={{ minWidth: "2.5rem" }}>{action.icon}</ListItemIcon>
                    <ListItemText primary={action.label()} />
                    <Button variant={recording === action.id ? "contained" : "outlined"} size="small" sx={{ minWidth: { xs: "6rem", md: "8rem" }, flexShrink: 0, textTransform: "none" }}
                        aria-label={t("patrol:hotkeys.change", { action: action.label() })}
                        onClick={() => setRecording(action.id)} onBlur={() => setRecording(null)} onKeyDown={e => record(action, e)}>
                        {recording === action.id ? t("patrol:hotkeys.press") : keys || t("patrol:hotkeys.none")}
                    </Button>
                    <Tooltip title={t("patrol:hotkeys.clear")}><span>
                        <IconButton disabled={!keys} onClick={() => onSave({ ...custom, [action.id]: "" })}><Clear fontSize="small" /></IconButton>
                    </span></Tooltip>
                </ListItem>;
            })}
        </List>
        <Alert severity="info">{t("patrol:hotkeys.frameNote")}</Alert>
        <Box><Button startIcon={<Replay />} disabled={Object.keys(custom).length === 0} onClick={() => onSave(null)}>{t("patrol:hotkeys.reset")}</Button></Box>
    </Stack>;
}
