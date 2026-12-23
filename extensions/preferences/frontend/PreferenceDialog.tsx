import * as React from "react";
import { useTranslation } from "react-i18next";
import { Dialog, IconButton, Tooltip, Typography } from "@mui/material";
import { Close, Settings } from "@mui/icons-material";
import { LocalisedButtons, preferenceGroups, PreferenceList, preferencesOpen, SaveStatus, SettingsLayout, useNarrow } from "@sage/frontend";

function Content({ page }: { page: string }): JSX.Element {
    const { t } = useTranslation();
    const lB = LocalisedButtons();
    const groups = preferenceGroups();
    const pages = groups.map(g => ({ id: g.groupId, title: g.name, icon: g.icon ?? <Settings /> }));
    const index = Math.max(0, groups.findIndex(g => g.groupId === page));
    const group = groups[index];

    return <>
        <SettingsLayout label={t("preferences:title")} pages={pages} current={pages[index]} onSelect={id => preferencesOpen().set({ page: id })}
            heading={<><Typography variant="h5" component="p">{t("preferences:title")}</Typography><SaveStatus /></>}>
            <PreferenceList groups={[group]} />
        </SettingsLayout>
        <Tooltip title={lB.CLOSE}>
            <IconButton aria-label={lB.CLOSE} onClick={() => preferencesOpen().set(null)} sx={{ position: "absolute", top: "1rem", right: "1.25rem" }}><Close /></IconButton>
        </Tooltip>
    </>;
}

export default function PreferenceDialog(): JSX.Element {
    const open = preferencesOpen().useValue();
    const { t } = useTranslation();
    const narrow = useNarrow();
    return <Dialog open={open !== null} onClose={() => preferencesOpen().set(null)} fullWidth maxWidth="lg" fullScreen={narrow} aria-label={t("preferences:title")}
        PaperProps={{ sx: { height: narrow ? "100%" : "min(48rem, 90vh)", bgcolor: "background.default", backgroundImage: "none" } }}>
        {open && <Content page={open.page} />}
    </Dialog>;
}
