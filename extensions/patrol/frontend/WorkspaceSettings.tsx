import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Box, Typography } from "@mui/material";
import { Contained, contributionsTo, createStore, Panel, service, SettingsLayout, WorkspaceIcon } from "@sage/frontend";

export const settingsSection = createStore<string>("");

export default function WorkspaceSettings(): JSX.Element {
    const { t } = useTranslation();
    const { current, canManage } = service("workspaces");
    const workspace = current.useValue();
    const chosen = settingsSection.useValue();
    const sections = contributionsTo("workspace.settings").filter(s => s.personal || canManage());
    const index = Math.max(0, sections.findIndex(s => s.id === chosen));
    const section = sections[index];
    const pages = sections.map(s => ({ id: s.id, title: s.title(), icon: s.icon }));

    return <SettingsLayout label={t("patrol:settings.tabTitle")} pages={pages} current={pages[index]} onSelect={settingsSection.set}
        heading={<Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <WorkspaceIcon icon={workspace.workspaceConfig.icon} size={40} />
            <Typography variant="subtitle1" sx={{ fontWeight: "bold", lineHeight: 1.2, overflowWrap: "anywhere", minWidth: 0 }}>{workspace.workspaceName}</Typography>
        </Box>}>
        {!canManage() && <Alert severity="info" sx={{ mb: 2 }}>{t("patrol:settings.member")}</Alert>}
        <Panel><Contained key={section.id}><section.Component /></Contained></Panel>
    </SettingsLayout>;
}
