import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, LinearProgress, Stack, Typography } from "@mui/material";
import { OpenInNew } from "@mui/icons-material";
import {
    api, createStore, currentUser, findService, LocalisedButtons, ProfilePicture, SageUI, service, UserChips, UserProfile, WorkspaceIcon, WorkspaceIconSpec,
} from "@sage/frontend";
import { UserEntry } from "../../../common/src/objects/APIEntries";
import { displayName, plainName } from "./common";

interface Profile {
    user: UserEntry;
    profile: UserProfile;
    shared: { id: string, name: string, icon?: WorkspaceIconSpec }[];
    activity: Record<string, number>;
}

export const profileStore = createStore<string | null>(null);

export default function ProfileDialog(): JSX.Element {
    const { t, i18n } = useTranslation();
    const lB = LocalisedButtons();
    const userID = profileStore.useValue();
    const workspace = service("workspaces").current.useValue();
    const [data, setData] = React.useState<Profile | null>(null);
    const [error, setError] = React.useState("");

    React.useEffect(() => {
        setData(null);
        setError("");
        if (!userID) return;
        let stale = false;
        api("workspaces").get<Profile>("profile", { userID })
            .then(d => { if (!stale) setData(d); })
            .catch(e => { if (!stale) setError(e.message); });
        return () => { stale = true; };
    }, [userID]);

    if (!userID) return null;
    const close = () => profileStore.set(null);
    const isMe = userID === currentUser().userID;
    const name = data && plainName(data.user.username);
    const wikiID = workspace && findService("wikis")?.main();

    return <Dialog open fullWidth maxWidth="sm" onClose={close}>
        <DialogContent>
            {error && <Alert severity="error">{error}</Alert>}
            {!data && !error && <LinearProgress />}
            {data && <Stack spacing={2}>
                <Stack direction="row" spacing={2} alignItems="center">
                    <ProfilePicture username={name} profilePicture={data.profile.profilePicture} size={72} />
                    <Box>
                        <Typography variant="h5">{displayName({ username: data.user.username, profile: data.profile })}</Typography>
                        <Typography variant="body2" color="text.secondary">
                            {name} · {t("workspaces:profile.since", { date: new Date(data.user.creationDate).toLocaleDateString(i18n.language, { month: "long", year: "numeric" }) })}
                        </Typography>
                    </Box>
                </Stack>
                <UserChips user={data.user} />
                <Typography sx={{ whiteSpace: "pre-line" }}>{data.profile.bio || t("workspaces:profile.noBio")}</Typography>
                {data.shared.length > 0 && <Box>
                    <Typography variant="subtitle1" gutterBottom>{t(isMe ? "workspaces:profile.mine" : "workspaces:profile.shared")}</Typography>
                    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                        {data.shared.map(w => <Chip key={w.id} label={w.name} avatar={<span><WorkspaceIcon icon={w.icon} size={24} /></span>} />)}
                    </Box>
                </Box>}
                {data.shared.length > 0 && <Box>
                    <Typography variant="subtitle1" gutterBottom>{t("workspaces:profile.activity")}</Typography>
                    {Object.keys(data.activity).length === 0 ? <Typography variant="body2" color="text.secondary">{t("workspaces:profile.noActivity")}</Typography> :
                        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                            {Object.entries(data.activity).map(([action, count]) => <Chip key={action} variant="outlined" label={`${t(`workspaces:did.${action}`)}: ${count}`} />)}
                        </Box>}
                </Box>}
            </Stack>}
        </DialogContent>
        <DialogActions>
            {isMe && <Button onClick={() => {
                close();
                SageUI.openPreferences("profile");
            }}>{t("workspaces:profile.edit")}</Button>}
            {data && wikiID && <Button startIcon={<OpenInNew />} href={findService("wikis")?.url(wikiID, `User talk:${name}`)} target="_blank" rel="noreferrer">
                {t("workspaces:profile.talk")}
            </Button>}
            <Button onClick={close}>{lB.CLOSE}</Button>
        </DialogActions>
    </Dialog>;
}
