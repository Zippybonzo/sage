import * as React from "react";
import { useTranslation } from "react-i18next";
import { Badge, Box, Button, Divider, IconButton, List, ListItem, ListItemAvatar, ListItemButton, ListItemText, MenuItem, Select, Stack, TextField, Tooltip, Typography } from "@mui/material";
import { ContentCopy, Delete, Link, PersonRemove } from "@mui/icons-material";
import { api, LocalisedButtons, Member, ProfilePicture, SageUI, service } from "@sage/frontend";
import { ago, displayName, plainName } from "./common";

interface OpenInvite {
    inviteID: string;
    username: string | null;
    expiryDate: string;
}

const linkTo = (inviteID: string) => `${window.location.origin}/#/invite/${inviteID}`;

export default function MemberSettings(): JSX.Element {
    const { t, i18n } = useTranslation();
    const { current, canManage, online: onlineStore, useMembers } = service("workspaces");
    const workspace = current.useValue();
    const online = onlineStore.useValue();
    const members = useMembers();
    const manage = canManage() && !workspace.workspaceConfig.practice;
    const [invites, setInvites] = React.useState<OpenInvite[]>([]);
    const [name, setName] = React.useState("");
    const { sageWorkspaceID: workspaceID } = workspace;

    const loadInvites = () => manage && api("workspaces").get<OpenInvite[]>("openinvites", { workspaceID }).then(setInvites);
    React.useEffect(() => { loadInvites(); }, [workspaceID]);

    const attempt = async (request: Promise<unknown>) => {
        try {
            await request;
            await loadInvites();
        } catch (e) {
            SageUI.showSnackbar(e.message, { variant: "error" });
        }
    };

    const copy = (inviteID: string) => navigator.clipboard.writeText(linkTo(inviteID))
        .then(() => SageUI.showSnackbar(t("workspaces:members.copied"), { variant: "success" }))
        .catch(() => SageUI.showAlertBox(linkTo(inviteID), t("workspaces:members.link")));

    const remove = async (member: Member) => {
        const lB = LocalisedButtons();
        const answer = await SageUI.showAlertBox(t("workspaces:members.removeConfirm", { user: displayName(member) }), t("workspaces:members.remove"), [lB.CANCEL, lB.YES]);
        if (answer !== lB.YES) return;
        await attempt(api("workspaces").delete("member", { workspaceID, userID: member.userID })
            .then(() => service("workspaces").load(workspaceID)));
    };

    const order = { owner: 0, manager: 1, member: 2 };
    const outranks = (m: Member) => workspace.role === "owner" ? m.role !== "owner" : workspace.role === "manager" && m.role === "member";

    return <Stack spacing={2}>
        {manage && <>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                <TextField size="small" sx={{ flex: "1 1 12rem" }} label={t("workspaces:members.username")} value={name} onChange={e => setName(e.target.value)} />
                <Button variant="contained" disabled={!name.trim()} onClick={() => attempt(
                    api("workspaces").put("invite", { workspaceID, username: name }).then(() => setName("")))}>
                    {t("workspaces:members.invite")}
                </Button>
                <Button variant="outlined" startIcon={<Link />} onClick={() => attempt(
                    api("workspaces").put<{ inviteID: string }>("invite", { workspaceID }).then(({ inviteID }) => copy(inviteID)))}>
                    {t("workspaces:members.createLink")}
                </Button>
            </Box>
            <Typography variant="body2" color="text.secondary">{t("workspaces:members.inviteHelp")}</Typography>
            {invites.length > 0 && <Box>
                <Typography variant="subtitle1">{t("workspaces:members.open")}</Typography>
                <List dense>
                    {invites.map(i => <ListItem key={i.inviteID} secondaryAction={<>
                        {!i.username && <Tooltip title={t("workspaces:members.copy")}><IconButton onClick={() => copy(i.inviteID)}><ContentCopy /></IconButton></Tooltip>}
                        <Tooltip title={t("workspaces:members.withdraw")}>
                            <IconButton edge="end" onClick={() => attempt(api("workspaces").delete("invite", { inviteID: i.inviteID }))}><Delete /></IconButton>
                        </Tooltip>
                    </>}>
                        <ListItemText primary={i.username ? plainName(i.username) : t("workspaces:members.link")}
                            secondary={t("workspaces:members.expires", { when: ago(i.expiryDate, i18n.language) })} />
                    </ListItem>)}
                </List>
            </Box>}
            <Divider />
        </>}

        <List>
            {[...members].sort((a, b) => order[a.role] - order[b.role]).map(m => <ListItem key={m.userID} disablePadding secondaryAction={<>
                {workspace.role === "owner" && m.role !== "owner" ? <Select size="small" value={m.role}
                    inputProps={{ "aria-label": t("workspaces:members.roleOf", { user: displayName(m) }) }}
                    onChange={e => attempt(api("workspaces").put("member", { workspaceID, userID: m.userID, role: e.target.value }))}>
                    <MenuItem value="member">{t("workspaces:roles.member")}</MenuItem>
                    <MenuItem value="manager">{t("workspaces:roles.manager")}</MenuItem>
                </Select> : <Typography component="span" variant="body2" color="text.secondary">{t(`workspaces:roles.${m.role}`)}</Typography>}
                {outranks(m) && <Tooltip title={t("workspaces:members.remove")}>
                    <IconButton onClick={() => remove(m)}><PersonRemove /></IconButton>
                </Tooltip>}
            </>}>
                <ListItemButton onClick={() => service("profiles").open(m.userID)}>
                    <ListItemAvatar>
                        <Badge variant="dot" color="success" overlap="circular" invisible={!online.includes(m.userID)}
                            anchorOrigin={{ vertical: "bottom", horizontal: "right" }}>
                            <ProfilePicture username={plainName(m.username)} profilePicture={m.profile.profilePicture} size={40} />
                        </Badge>
                    </ListItemAvatar>
                    <ListItemText primary={displayName(m)} secondary={online.includes(m.userID) ? t("workspaces:members.online") : plainName(m.username)} />
                </ListItemButton>
            </ListItem>)}
        </List>
    </Stack>;
}
