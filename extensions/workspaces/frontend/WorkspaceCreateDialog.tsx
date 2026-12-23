import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField } from "@mui/material";
import { api, LocalisedButtons, navigate, SageUI, WorkspaceIconSpec } from "@sage/frontend";
import IconPicker from "./IconPicker";

export default function WorkspaceCreateDialog(props: { onClose: () => void }): JSX.Element {
    const { t } = useTranslation();
    const lB = LocalisedButtons();
    const [name, setName] = React.useState("");
    const [blurb, setBlurb] = React.useState("");
    const [icon, setIcon] = React.useState<WorkspaceIconSpec>({ type: "project", name: "wikipedia" });
    const [busy, setBusy] = React.useState(false);
    const [error, setError] = React.useState("");

    const create = async () => {
        setBusy(true);
        try {
            const workspaces = api("workspaces");
            const { id } = await workspaces.put<{ id: string }>("create", { title: name, description: "" });

            try {
                await workspaces.put("config", { workspaceID: id, key: "icon", value: icon });
                if (blurb) await workspaces.put("config", { workspaceID: id, key: "blurb", value: blurb });
            } catch (e) {
                SageUI.showSnackbar(e.message, { variant: "error" });
            }
            navigate("workspace", id);
        } catch (e) {
            setError(e.message);
            setBusy(false);
        }
    };

    return <Dialog open fullWidth maxWidth="sm" onClose={busy ? undefined : props.onClose}>
        <DialogTitle>{t("workspaces:create.title")}</DialogTitle>
        <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
                <IconPicker value={icon} onChange={setIcon} />
                <TextField autoFocus label={t("workspaces:general.name")} value={name} inputProps={{ maxLength: 50 }}
                    helperText={t("workspaces:create.nameHelp")} onChange={e => setName(e.target.value)} />
                <TextField label={t("workspaces:general.blurb")} value={blurb} inputProps={{ maxLength: 160 }}
                    helperText={t("workspaces:create.blurbHelp")} onChange={e => setBlurb(e.target.value)} />
                {error && <Alert severity="error">{error}</Alert>}
            </Stack>
        </DialogContent>
        <DialogActions>
            <Button disabled={busy} onClick={props.onClose}>{lB.CANCEL}</Button>
            <Button variant="contained" disabled={busy || name.trim().length < 3} onClick={create}>{lB.CREATE}</Button>
        </DialogActions>
    </Dialog>;
}
