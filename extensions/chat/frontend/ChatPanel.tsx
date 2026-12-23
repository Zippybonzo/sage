import * as React from "react";
import { useTranslation } from "react-i18next";
import { Badge, Box, Button, Checkbox, Divider, Drawer, FormControlLabel, IconButton, List, ListItem, ListItemAvatar, ListItemText, Tab, Tabs, TextField, Tooltip, Typography } from "@mui/material";
import { Close, Delete, Send } from "@mui/icons-material";
import { api, can, currentUser, LocalisedButtons, ProfilePicture, SageUI, service } from "@sage/frontend";
import { DateTime } from "luxon";
import { Channel, follow, lists, load, markRead, Message, panel, unread } from "./store";

function Messages({ channel }: { channel: Channel }): JSX.Element {
    const { t, i18n } = useTranslation();
    const { canManage } = service("workspaces");
    const messages = lists[channel].useValue();
    const end = React.useRef<HTMLDivElement>(null);
    React.useEffect(() => { end.current?.scrollIntoView(); }, [messages.length, channel]);

    const canRemove = (m: Message) => m.userID === currentUser().userID || (channel === "notices" ? can("notices.manage") : canManage());
    const remove = (m: Message) => api("chat").delete("message", { messageID: m.messageID })
        .catch(e => SageUI.showSnackbar(e.message, { variant: "error" }));

    return <Box sx={{ flex: 1, overflowY: "auto" }}>
        {messages.length === 0 && <Typography align="center" color="text.secondary" sx={{ p: 3 }}>{t("chat:empty")}</Typography>}
        <List dense>
            {messages.map(m => {
                const username = m.username.replace(/^[^:]+:/, "");
                return <ListItem key={m.messageID} alignItems="flex-start" sx={m.isImportant ? { borderLeft: 4, borderColor: "warning.main" } : undefined}
                    secondaryAction={canRemove(m) && <Tooltip title={t("chat:remove")}><IconButton size="small" onClick={() => remove(m)}><Delete fontSize="small" /></IconButton></Tooltip>}>
                    <ListItemAvatar><ProfilePicture username={username} profilePicture={m.profile?.profilePicture} size={32} /></ListItemAvatar>
                    <ListItemText
                        primary={<>
                            <Button size="small" sx={{ textTransform: "none", p: 0, minWidth: 0 }} onClick={() => service("profiles").open(m.userID)}>{m.profile?.nickname || username}</Button>
                            <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                                {DateTime.fromISO(m.date).setLocale(i18n.language).toLocaleString(DateTime.DATETIME_SHORT)}
                            </Typography>
                        </>}
                        secondary={m.text} secondaryTypographyProps={{ color: "text.primary", sx: { whiteSpace: "pre-wrap", overflowWrap: "anywhere" } }} />
                </ListItem>;
            })}
        </List>
        <div ref={end} />
    </Box>;
}

function Compose({ channel }: { channel: Channel }): JSX.Element {
    const { t } = useTranslation();
    const [text, setText] = React.useState("");
    const [isImportant, setImportant] = React.useState(false);
    const [busy, setBusy] = React.useState(false);
    if (channel === "notices" && !can("notices.post")) return null;

    const send = async () => {
        if (!text.trim() || busy) return;
        setBusy(true);
        try {
            if (channel === "notices") await api("chat").put("notice", { text, isImportant });
            else await api("chat").put("message", { workspaceID: service("workspaces").current.get().sageWorkspaceID, text });
            setText("");
            setImportant(false);
        } catch (e) {
            SageUI.showSnackbar(e.message, { variant: "error" });
        }
        setBusy(false);
    };

    return <Box component="form" sx={{ p: 1.5 }} onSubmit={(e: React.FormEvent) => {
        e.preventDefault();
        send();
    }}>
        <Box sx={{ display: "flex", alignItems: "flex-end", gap: 1 }}>
            <TextField fullWidth multiline maxRows={5} size="small" label={t(channel === "notices" ? "chat:notice" : "chat:message")} value={text}
                inputProps={{ maxLength: 500 }} onChange={e => setText(e.target.value)} onKeyDown={e => {
                    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
                    e.preventDefault();
                    send();
                }} />
            <IconButton type="submit" color="primary" disabled={busy || !text.trim()} aria-label={LocalisedButtons().SEND}><Send /></IconButton>
        </Box>
        {channel === "notices" && can("notices.manage") && <FormControlLabel label={t("chat:important")}
            control={<Checkbox size="small" checked={isImportant} onChange={e => setImportant(e.target.checked)} />} />}
        <Typography variant="caption" component="div" color="text.secondary">{t(channel === "notices" ? "chat:noticesHelp" : "chat:chatHelp")}</Typography>
    </Box>;
}

export default function ChatPanel(): JSX.Element {
    const { t } = useTranslation();
    const { open, channel } = panel.useValue();
    const counts = unread.useValue();
    const workspaceID = service("workspaces").current.useValue()?.sageWorkspaceID;

    React.useEffect(() => {
        if (!workspaceID || !can("chat.use")) return;
        load(workspaceID).catch(console.error);
        return follow();
    }, [workspaceID]);
    React.useEffect(() => { if (open) markRead(channel); }, [open, channel]);

    const close = () => panel.set({ open: false, channel });
    return <Drawer anchor="right" open={open} onClose={close} PaperProps={{ role: "dialog", sx: { width: "min(24rem, 100vw)" }, "aria-label": t("chat:title") }}>
        <Box sx={{ display: "flex", alignItems: "center", pr: 1 }}>
            <Tabs value={channel} onChange={(_, c) => panel.set({ open, channel: c })} sx={{ flex: 1 }}>
                {(["chat", "notices"] as const).map(c => <Tab key={c} value={c} label={<Badge badgeContent={counts[c]} color="error" sx={{ px: 1 }}>{t(`chat:${c}`)}</Badge>} />)}
            </Tabs>
            <IconButton aria-label={LocalisedButtons().CLOSE} onClick={close}><Close /></IconButton>
        </Box>
        <Divider />
        <Messages channel={channel} />
        <Divider />
        <Compose key={channel} channel={channel} />
    </Drawer>;
}
