import { Alert, Box, Button, Dialog, DialogContent, DialogTitle, IconButton, Stack, TextField } from "@mui/material";
import { Edit } from "@mui/icons-material";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { hasPermission } from "../../../../../common/src/permissions";
import { ProfileEntry, UserEntry } from "../../../../../common/src/objects/APIEntries";
import ProfilePicture, { ProfilePictures } from "./ProfilePicture";
import Sage from "../../../App";

const MAX_BIO = 240;

function PictureDialog(props: { username: string, current: string, onClose: () => void, onSelect: (picture: string) => void }): JSX.Element {
    const { t } = useTranslation();
    return <Dialog open onClose={props.onClose} fullWidth maxWidth="sm">
        <DialogTitle>{t("ui:ProfileEditor.profilePictureSelector.title")}</DialogTitle>
        <DialogContent sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(5.5rem, 1fr))", gap: 1, justifyItems: "center" }}>
            {["", ...ProfilePictures].map(picture => {
                const chosen = picture === props.current;
                return <IconButton key={picture} autoFocus={chosen} aria-label={picture.replace(/([a-z])([A-Z0-9])/g, "$1 $2") || t("ui:ProfileEditor.noPicture")} aria-pressed={chosen}
                    onClick={() => props.onSelect(picture)} sx={{ borderRadius: 4, ...(chosen && { bgcolor: "action.selected" }) }}>
                    <ProfilePicture profilePicture={picture} username={props.username} size={72} />
                </IconButton>;
            })}
        </DialogContent>
    </Dialog>;
}

export default function ProfileEditor(props: { user: UserEntry, profile: ProfileEntry, onSave: (profile: ProfileEntry) => void }): JSX.Element {
    const { t } = useTranslation();
    const username = props.user.username.replace(/^[^:]+:/, "");
    const [profile, setProfile] = React.useState({ nickname: "", bio: "", profilePicture: "", ...props.profile.profile });
    const [choosing, setChoosing] = React.useState(false);
    const customise = hasPermission(Sage.SG.CurrentUser.permissions, "profile.customise");
    const set = (changes: Partial<typeof profile>) => setProfile({ ...profile, ...changes });

    return <Box sx={{ display: "flex", flexWrap: "wrap", gap: 3, alignItems: "flex-start" }}>
        <Stack spacing={1} alignItems="center">
            <ProfilePicture profilePicture={profile.profilePicture} username={username} size={112} />
            <Button size="small" startIcon={<Edit />} onClick={() => setChoosing(true)}>{t("ui:ProfileEditor.setProfilePicture")}</Button>
        </Stack>
        <Stack spacing={2} sx={{ flex: "1 1 18rem" }}>
            {customise ? <>
                <TextField label={t("ui:ProfileEditor.nickname")} placeholder={username} InputLabelProps={{ shrink: true }} value={profile.nickname}
                    inputProps={{ maxLength: 40 }} onChange={e => set({ nickname: e.target.value })} />
                <TextField label={t("ui:ProfileEditor.bio")} multiline minRows={3} value={profile.bio} inputProps={{ maxLength: MAX_BIO }}
                    helperText={t("ui:ProfileEditor.left", { count: MAX_BIO - profile.bio.length })} onChange={e => set({ bio: e.target.value })} />
            </> : <Alert severity="info">{t("ui:ProfileEditor.NotApproved")}</Alert>}
            <Box><Button variant="contained" onClick={() => props.onSave({ ...props.profile, profile })}>{t("ui:ProfileEditor.save")}</Button></Box>
        </Stack>
        {choosing && <PictureDialog username={username} current={profile.profilePicture} onClose={() => setChoosing(false)} onSelect={profilePicture => { set({ profilePicture }); setChoosing(false); }} />}
    </Box>;
}
