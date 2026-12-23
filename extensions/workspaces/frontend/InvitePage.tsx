import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Box, Button, Container, Stack, Typography } from "@mui/material";
import { GroupAdd } from "@mui/icons-material";
import { api, AppHeader, LocalisedButtons, navigate, Shape, urlParams } from "@sage/frontend";

export default function InvitePage(): JSX.Element {
    const { t } = useTranslation();
    const [error, setError] = React.useState("");
    const [busy, setBusy] = React.useState(false);

    const accept = async () => {
        setBusy(true);
        try {
            const { id } = await api("workspaces").put<{ id: string }>("accept", { inviteID: urlParams()[0] });
            navigate("workspace", id);
        } catch (e) {
            setError(e.message);
            setBusy(false);
        }
    };

    return <Box sx={{ minHeight: "100vh", bgcolor: "background.default", color: "text.primary" }}>
        <AppHeader />
        <Container maxWidth="sm" sx={{ py: 6 }}>
            <Stack spacing={2}>
                <Shape shape="clover" hover="flower" size={120} tone="tertiary"><GroupAdd sx={{ fontSize: "3rem" }} /></Shape>
                <Typography variant="h4">{t("workspaces:invite.pageTitle")}</Typography>
                <Typography>{t("workspaces:invite.pageText")}</Typography>
                {error && <Alert severity="error">{error}</Alert>}
                <Stack direction="row" spacing={1}>
                    <Button variant="contained" disabled={busy} onClick={accept}>{t("workspaces:invite.accept")}</Button>
                    <Button onClick={() => navigate("")}>{LocalisedButtons().CANCEL}</Button>
                </Stack>
            </Stack>
        </Container>
    </Box>;
}
