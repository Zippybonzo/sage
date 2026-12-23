import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Box, Chip, Stack } from "@mui/material";
import { SageUI, service, WikiSelector } from "@sage/frontend";

export default function WikiSettings(): JSX.Element {
    const { t } = useTranslation();
    const workspace = service("workspaces").current.useValue();
    const chosen = workspace.workspaceConfig.wikis ?? [];

    const save = (wikis: string[]) => service("workspaces").setConfig("wikis", wikis)
        .catch(e => SageUI.showSnackbar(e.message, { variant: "error" }));

    return <Stack spacing={2}>
        {chosen.length === 0 && <Alert severity="info">{t("wiki:settings.empty")}</Alert>}
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
            {chosen.map(id => <Chip key={id} label={service("wikis").label(id)}
                onDelete={() => save(chosen.filter(w => w !== id))} />)}
        </Box>
        <WikiSelector onSelect={id => { if (!chosen.includes(id)) save([...chosen, id]); }} />
    </Stack>;
}
