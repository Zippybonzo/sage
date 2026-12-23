import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Box, Button, FormControlLabel, FormHelperText, Radio, RadioGroup, Stack, TextField, Typography } from "@mui/material";
import { api, LocalisedButtons, SageUI, service } from "@sage/frontend";
import IconPicker from "./IconPicker";

export default function GeneralSettings(): JSX.Element {
    const { t } = useTranslation();
    const workspace = service("workspaces").current.useValue();
    const { practice } = workspace.workspaceConfig;
    const initial = {
        name: workspace.workspaceName,
        description: workspace.workspaceDescription,
        blurb: workspace.workspaceConfig.blurb ?? "",
        icon: workspace.workspaceConfig.icon,
        access: !workspace.workspaceIsPublic ? "private" : workspace.workspaceIsJoinable ? "open" : "listed",
    };

    const [edited, setEdited] = React.useState<Partial<typeof initial>>({});
    const form = { ...initial, ...edited };
    const [busy, setBusy] = React.useState(false);
    const set = (changes: Partial<typeof initial>) => setEdited({ ...edited, ...changes });
    const changed = JSON.stringify(form) !== JSON.stringify(initial);

    const save = async () => {
        setBusy(true);
        const { setConfig, current, load } = service("workspaces");
        try {
            await api("workspaces").put("details", {
                workspaceID: workspace.sageWorkspaceID, name: form.name, description: form.description,
                isPublic: form.access !== "private", isJoinable: form.access === "open",
            });
            if (form.blurb !== initial.blurb) await setConfig("blurb", form.blurb);
            if (JSON.stringify(form.icon) !== JSON.stringify(initial.icon)) await setConfig("icon", form.icon);
            current.set({
                ...current.get(), workspaceName: form.name, workspaceDescription: form.description,
                workspaceIsPublic: form.access !== "private", workspaceIsJoinable: form.access === "open",
            });
            setEdited({});
            SageUI.showSnackbar(t("workspaces:saved"), { variant: "success" });
        } catch (e) {
            SageUI.showSnackbar(e.message, { variant: "error" });
            await load(workspace.sageWorkspaceID).catch(console.error);
        }
        setBusy(false);
    };

    return <Stack spacing={3}>
        <IconPicker value={form.icon} onChange={icon => set({ icon })} />
        <TextField label={t("workspaces:general.name")} value={form.name} inputProps={{ maxLength: 50 }} onChange={e => set({ name: e.target.value })} />
        <TextField label={t("workspaces:general.blurb")} value={form.blurb} inputProps={{ maxLength: 160 }}
            helperText={t("workspaces:general.blurbHelp", { left: 160 - form.blurb.length })} onChange={e => set({ blurb: e.target.value })} />
        <TextField label={t("workspaces:general.description")} value={form.description} inputProps={{ maxLength: 1500 }} multiline minRows={3}
            onChange={e => set({ description: e.target.value })} />

        {practice ? <Alert severity="info">{t("workspaces:practice.explain")}</Alert> : <Box>
            <Typography variant="subtitle1">{t("workspaces:general.access")}</Typography>
            <RadioGroup value={form.access} onChange={e => set({ access: e.target.value })}>
                {["private", "listed", "open"].map(value => <Box key={value} sx={{ mb: 1 }}>
                    <FormControlLabel value={value} control={<Radio />} label={t(`workspaces:general.accessOptions.${value}`)} />
                    <FormHelperText sx={{ ml: 4, mt: -0.5 }}>{t(`workspaces:general.accessHelp.${value}`)}</FormHelperText>
                </Box>)}
            </RadioGroup>
        </Box>}

        <Box><Button variant="contained" disabled={busy || !changed || form.name.trim().length < 3} onClick={save}>{LocalisedButtons().SAVE}</Button></Box>
    </Stack>;
}
