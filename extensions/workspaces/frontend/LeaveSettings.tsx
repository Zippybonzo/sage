import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Box, Button, Stack } from "@mui/material";
import { api, currentUser, LocalisedButtons, navigate, SageUI, service } from "@sage/frontend";

export default function LeaveSettings(): JSX.Element {
    const { t } = useTranslation();
    const workspace = service("workspaces").current.useValue();
    const lB = LocalisedButtons();
    const isOwner = workspace.role === "owner";
    const { sageWorkspaceID: workspaceID, workspaceName } = workspace;

    const run = async () => {
        const kind = isOwner ? "delete" : "leave";
        const answer = await SageUI.showAlertBox(t(`workspaces:${kind}.confirm`), t(`workspaces:${kind}.confirmTitle`, { workspaceTitle: workspaceName }), [lB.CANCEL, lB.YES]);
        if (answer !== lB.YES) return;
        try {
            if (isOwner) await api("workspaces").delete("delete", { workspaceID });
            else await api("workspaces").delete("member", { workspaceID, userID: currentUser().userID });
            navigate("");
        } catch (e) {
            SageUI.showSnackbar(e.message, { variant: "error" });
        }
    };

    return <Stack spacing={2}>
        <Alert severity="warning">{isOwner ? t("workspaces:delete.confirm") : t("workspaces:leave.confirm")}</Alert>
        <Box><Button variant="outlined" color="error" onClick={run}>{isOwner ? t("workspaces:deleteWorkspace") : t("workspaces:leave.button")}</Button></Box>
    </Stack>;
}
