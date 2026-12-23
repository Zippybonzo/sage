import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Box, Button, Checkbox, Chip, FormControlLabel, List, ListItem, ListItemText, Stack, Switch, Typography } from "@mui/material";
import { ArrowBack } from "@mui/icons-material";
import { currentUser, ProfilePicture, SageUI, LocalisedButtons, UserProfile, WorkspaceIcon, WorkspaceIconSpec } from "@sage/frontend";
import { mayChangeAccess, SUPER_OVERLORD } from "../../../common/src/permissions";
import type { Group } from "./Groups";
import LogList, { LogEntry } from "./LogList";
import { dateTime, Empty, Loaded, Panel, plainName, ReasonDialog } from "./parts";
import useAdmin, { admin } from "./useAdmin";
import { AdminUser, StatusChips } from "./Users";

interface Details {
    user: AdminUser;
    profile: UserProfile;
    groups: string[];
    activity: { action: string, total: number }[];
    workspaces: { id: string, name: string, icon?: WorkspaceIconSpec, isOwner: boolean }[] | null;
    log: LogEntry[] | null;
    editable: boolean;
}

const FLAGS = ["isApproved", "isVerified", "isAdmin", "isSuspended", "isLocked"] as const;
type Flag = typeof FLAGS[number];

export default function UserPage({ userID, onBack }: { userID: string, onBack: () => void }): JSX.Element {
    const { t } = useTranslation();
    const { data, error, loading, change } = useAdmin<Details>("user", { userID });
    const groups = useAdmin<{ groups: Group[] }>("groups").data?.groups.filter(g => !g.builtin) ?? [];
    const [asking, setAsking] = React.useState<Flag | null>(null);

    const setFlag = (flag: Flag, on: boolean, reason?: string) => change(admin.put("user", { userID, flags: { [flag]: on }, reason }));
    const setOverlord = async (user: AdminUser, on: boolean) => {
        const lB = LocalisedButtons();
        if (on && await SageUI.showAlertBox(t("admin:flags.isOverlord.confirm"), t("admin:flags.isOverlord.ask", { user: plainName(user.username) }), [lB.CANCEL, lB.YES]) !== lB.YES) return;
        change(admin.put("user", { userID, flags: { isOverlord: on } }));
    };
    const clearProfile = async () => {
        const lB = LocalisedButtons();
        const answer = await SageUI.showAlertBox(t("admin:user.clearConfirm"), t("admin:user.clear"), [lB.CANCEL, lB.YES]);
        if (answer === lB.YES) change(admin.delete("profile", { userID }));
    };

    return <Stack spacing={2}>
        <Box><Button startIcon={<ArrowBack />} onClick={onBack}>{t("admin:user.back")}</Button></Box>
        <Loaded data={data} error={error}>{({ user, profile, editable, ...d }) => {
            const me = currentUser();
            const isSuper = me.userID === SUPER_OVERLORD;
            const accessEditable = editable && mayChangeAccess(me, user);
            return <>
                <Panel>
                    <Stack direction="row" spacing={2.5} alignItems="center">
                        <ProfilePicture username={user.username} profilePicture={profile.profilePicture} size={88} />
                        <Box sx={{ minWidth: 0, flex: 1 }}>
                            <Typography variant="h5" component="h2" sx={{ overflowWrap: "anywhere" }}>{plainName(user.username)}</Typography>
                            {profile.nickname && <Typography>{profile.nickname}</Typography>}
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                                {t("admin:user.dates", { joined: dateTime(user.creationDate), online: dateTime(user.lastOnline) })}
                            </Typography>
                            <StatusChips user={user} />
                        </Box>
                    </Stack>
                    {profile.bio && <Typography variant="body2" sx={{ mt: 2, whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{profile.bio}</Typography>}
                    {editable && (profile.bio || profile.nickname || profile.profilePicture) && <Button size="small" color="error" sx={{ mt: 1 }} onClick={clearProfile}>{t("admin:user.clear")}</Button>}
                </Panel>

                <Panel title={t("admin:user.access")}>
                    {!accessEditable && <Alert severity="info" sx={{ mb: 1 }}>{t(user.userID === SUPER_OVERLORD ? "admin:user.superOverlord" : "admin:user.readOnly")}</Alert>}
                    <List disablePadding>
                        {accessEditable && FLAGS.filter(flag => flag !== "isAdmin" || isSuper || me.isOverlord).filter(flag => !(user.userID === me.userID && (flag === "isSuspended" || flag === "isLocked"))).map(flag =>
                            <ListItem key={flag} disableGutters secondaryAction={<Switch edge="end" checked={user[flag]} color={flag === "isSuspended" || flag === "isLocked" ? "error" : "primary"}
                                inputProps={{ "aria-label": t(`admin:flags.${flag}.name`) }}
                                onChange={(_, on) => { if (on && (flag === "isSuspended" || flag === "isLocked")) setAsking(flag); else setFlag(flag, on); }} />}>
                                <ListItemText primary={t(`admin:flags.${flag}.name`)} secondary={t(`admin:flags.${flag}.help`)} />
                            </ListItem>)}
                        <ListItem disableGutters secondaryAction={isSuper && accessEditable
                            ? <Switch edge="end" checked={user.isOverlord} inputProps={{ "aria-label": t("admin:flags.isOverlord.name") }} onChange={(_, on) => setOverlord(user, on)} />
                            : <Checkbox edge="end" disabled checked={user.isOverlord} inputProps={{ "aria-label": t("admin:flags.isOverlord.name") }} />}>
                            <ListItemText primary={t("admin:flags.isOverlord.name")} secondary={t("admin:flags.isOverlord.help")} />
                        </ListItem>
                    </List>
                    {groups.length > 0 && (accessEditable || d.groups.length > 0) && <Box sx={{ mt: 1 }}>
                        <Typography variant="subtitle2">{t("admin:user.groups")}</Typography>
                        {accessEditable ? groups.map(g => <FormControlLabel key={g.id} label={g.name} control={<Checkbox disabled={loading} checked={d.groups.includes(g.id)}
                            onChange={(_, on) => change(admin.put("user", { userID, groups: on ? [...d.groups, g.id] : d.groups.filter(id => id !== g.id) }))} />} />)
                            : d.groups.map(id => <Chip key={id} sx={{ mr: 0.5, mt: 0.5 }} label={groups.find(g => g.id === id)?.name ?? id} />)}
                    </Box>}
                </Panel>

                <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" } }}>
                    {d.workspaces && <Panel title={t("admin:user.workspaces")}>
                        {d.workspaces.length === 0 ? <Empty text={t("admin:user.noWorkspaces")} /> : <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                            {d.workspaces.map(w => <Chip key={w.id} avatar={<span><WorkspaceIcon icon={w.icon} size={24} /></span>} label={w.isOwner ? t("admin:user.owner", { name: w.name }) : w.name} />)}
                        </Box>}
                    </Panel>}
                    <Panel title={t("admin:user.activity")}>
                        {d.activity.length === 0 ? <Empty text={t("admin:user.noActivity")} /> : <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                            {d.activity.map(a => <Chip key={a.action} variant="outlined" label={`${t(`admin:wikiActions.${a.action}`, { defaultValue: a.action })}: ${a.total}`} />)}
                        </Box>}
                    </Panel>
                </Box>
                {d.log && <Panel title={t("admin:user.log")}>{d.log.length === 0 ? <Empty text={t("admin:nothing")} /> : <LogList entries={d.log} />}</Panel>}

                {asking && <ReasonDialog title={t(`admin:flags.${asking}.ask`, { user: plainName(user.username) })} text={t(`admin:flags.${asking}.help`)} confirm={t(`admin:flags.${asking}.do`)}
                    onConfirm={reason => setFlag(asking, true, reason)} onClose={() => setAsking(null)} />}
            </>;
        }}</Loaded>
    </Stack>;
}
