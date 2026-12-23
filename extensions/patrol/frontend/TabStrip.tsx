import * as React from "react";
import { useTranslation } from "react-i18next";
import { Box, IconButton, Stack, Tab, Tabs, Typography } from "@mui/material";
import { Close } from "@mui/icons-material";
import { closeTab, selectTab, tabStore } from "./tabs";

export default function TabStrip(props: { layout: "horizontal" | "vertical" }): JSX.Element {
    const { t } = useTranslation();
    const { tabs, active } = tabStore.useValue();
    const vertical = props.layout === "vertical";

    return <Tabs
        value={active} onChange={(_, key) => selectTab(key)}
        orientation={props.layout} variant="scrollable" scrollButtons="auto"
        aria-label={t("patrol:header.tabs")}
        sx={{
            flexShrink: 0, minHeight: "2.5rem", borderColor: "divider",
            ...(vertical ? { width: "13rem", borderRight: 1 } : { borderBottom: 1 }),
        }}
    >
        {tabs.map((tab, i) => <Tab key={tab.key} value={tab.key} component="div" title={`${tab.title}\n${tab.subtitle ?? ""}`}
            onAuxClick={(e: React.MouseEvent) => { if (e.button === 1) closeTab(tab.key); }}
            sx={{
                textTransform: "none", minHeight: "2.5rem", py: 0.25, pl: 1.5, pr: 0.5,
                ...(vertical ? { maxWidth: "none", alignItems: "stretch" } : { width: i === 0 ? "auto" : "14rem" }),
            }}
            label={<Stack direction="row" spacing={1} alignItems="center" sx={{ width: "100%" }}>
                {tab.icon}
                <Box sx={{ flex: 1, minWidth: 0, textAlign: "left" }}>
                    <Typography variant="body2" noWrap>{tab.title}</Typography>
                    {tab.subtitle && <Typography variant="caption" component="div" noWrap color="text.secondary" sx={{ lineHeight: 1.2 }}>{tab.subtitle}</Typography>}
                </Box>
                {i > 0 && <IconButton size="small" aria-label={t("patrol:header.closeTab", { title: tab.title })} onClick={e => {
                    e.stopPropagation();
                    closeTab(tab.key);
                }}><Close fontSize="inherit" /></IconButton>}
            </Stack>} />)}
    </Tabs>;
}
