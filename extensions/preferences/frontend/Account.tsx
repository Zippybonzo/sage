import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Box, Button, Dialog, DialogContent, DialogTitle, Typography } from "@mui/material";
import { Logout } from "@mui/icons-material";
import { authManager, currentProfile, currentUser, LocalisedButtons, Panel, ProfileEditor, SageUI, setLoading, UserChips, WikiSelector } from "@sage/frontend";
import type { ProfileEntry } from "../../../common/src/objects/APIEntries";

export function Profile(): JSX.Element {
    const { t } = useTranslation();
    const save = async ({ profile }: ProfileEntry) => {
        setLoading(true);
        await authManager().updateProfile(profile).then(
            () => SageUI.showSnackbar(t("preferences:profile.saved"), { variant: "success" }),
            () => SageUI.showSnackbar(t("login:firstTimeSetup.profile.error.message"), { variant: "error" }),
        );
        setLoading(false);
    };

    return <Panel title={t("preferences:profile.edit")}><ProfileEditor user={currentUser()} profile={currentProfile()} onSave={save} /></Panel>;
}

export default function Account(): JSX.Element {
    const { t } = useTranslation();
    const user = currentUser();
    const [choosing, setChoosing] = React.useState(false);

    const check = async (wikiID: string) => {
        setChoosing(false);
        setLoading(true);
        const checked = await authManager().unlockAccount(wikiID).catch((): null => null);
        setLoading(false);
        if (checked?.isApproved) window.location.reload();
        else SageUI.showSnackbar(t(checked ? "preferences:profile.notEligible" : "preferences:profile.checkFailed"), { variant: checked ? "info" : "error" });
    };

    return <>
        <Panel title={t("preferences:profile.account")}>
            <Typography>{user.username.replace(/^[^:]+:/, "")}</Typography>
            <UserChips user={user} />
            {!user.isApproved && <Alert severity="info" sx={{ my: 1 }} action={<Button color="inherit" onClick={() => setChoosing(true)}>{t("preferences:profile.check")}</Button>}>
                {t("preferences:profile.approval")}
            </Alert>}
            <Box sx={{ mt: 1 }}><Button startIcon={<Logout />} onClick={() => SageUI.confirmLogout()}>{LocalisedButtons().LOGOUT}</Button></Box>
        </Panel>
        <Dialog open={choosing} onClose={() => setChoosing(false)} fullWidth maxWidth="lg">
            <DialogTitle>{t("preferences:profile.check")}</DialogTitle>
            <DialogContent><WikiSelector onSelect={check} /></DialogContent>
        </Dialog>
    </>;
}
