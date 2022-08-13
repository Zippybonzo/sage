// The main WorkspaceSettings view. Each section may be divided off into a separate component.
import * as React from "react";
import { useTranslation } from "react-i18next";
import { createState, useState } from "@hookstate/core"; // Persist state across tabs
import { Button, Container, Typography } from "@mui/material";
import TeyoraUI from "../../../TeyoraUI";

// Keep a list of our setting groups and their rendering components.
interface SettingsGroup {
    title: string; // i18n key
    render: () => JSX.Element;
}

const settingsGroups: SettingsGroup[] = [
    {
        title: "patrol:settings.general",
        render: () => <Typography>General settings</Typography>,
    }
];

export default function WorkspaceSettings() {
    const { t } = useTranslation();
    return <Container>
        <Typography variant="h4">
            {t("patrol:settings.title")}
        </Typography>
        {/* Explain what "workspace", "local" and "user" settings mean */}
        <Typography variant="h6">
            {t("patrol:settings.description")}
        </Typography>
        <Button onClick={() => {
            // Open the users settings
            TeyoraUI.openPreferences();
        }}>
            Open user prefs
        </Button>
    </Container>;
}