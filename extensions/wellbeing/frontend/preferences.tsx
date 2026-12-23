import * as React from "react";
import { useTranslation } from "react-i18next";
import { Box, Button, Typography } from "@mui/material";
import { SelfImprovement } from "@mui/icons-material";
import { can, i18n, Panel, PreferenceGroup, PreferenceType, preferencesOpen, usePreferences } from "@sage/frontend";
import { startBreak } from "../usage";
import { duration, intervalOf, intervals, LENGTHS, LIMITS, settings, update, usage } from "./store";

function Today(): JSX.Element {
    const { t } = useTranslation();
    usePreferences();
    const { today, stretch, snoozed } = usage.useValue();
    const { interval, length } = settings();
    const left = intervalOf(interval) + snoozed - stretch;
    const figures = [
        [t("wellbeing:today.total"), duration(today)],
        [t("wellbeing:today.stretch"), duration(stretch)],
        [t("wellbeing:today.next"), interval === "never" ? t("wellbeing:today.off") : duration(Math.max(0, left))],
    ];
    return <Panel>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 3, alignItems: "center" }}>
            {figures.map(([label, value]) => <Box key={label} sx={{ flex: "1 1 8rem" }}>
                <Typography variant="h5" component="p">{value}</Typography>
                <Typography variant="body2" color="text.secondary">{label}</Typography>
            </Box>)}
            <Button variant="contained" onClick={() => {
                preferencesOpen().set(null);
                update(u => startBreak(u, Date.now(), length));
            }}>{t("wellbeing:today.start")}</Button>
        </Box>
    </Panel>;
}

export function wellbeingGroup(): PreferenceGroup {
    const { t } = i18n;
    const { interval } = settings();
    const minutes = (id: string) => t("wellbeing:minutes", { count: Number(id) });
    return {
        groupId: "wellbeing",
        name: t("wellbeing:name"),
        icon: <SelfImprovement />,
        preferences: [
            { id: "today", name: "", type: PreferenceType.CUSTOM, bare: true, render: () => <Today /> },
            {
                id: "breakInterval",
                name: t("wellbeing:interval.name"),
                description: t(can("preferences.advanced") ? "wellbeing:interval.description" : "wellbeing:interval.limited"),
                type: PreferenceType.RADIO,
                default: interval,
                options: intervals().map(id => ({ id, label: id === "never" ? t("wellbeing:interval.never") : minutes(id) })),
            },
            {
                id: "breakLength", name: t("wellbeing:length.name"), type: PreferenceType.RADIO, default: "5",
                options: LENGTHS.map(id => ({ id, label: minutes(id) })),
            },
            {
                id: "style", name: t("wellbeing:style.name"), description: t("wellbeing:style.description"), type: PreferenceType.RADIO, default: "dialog",
                options: ["dialog", "message"].map(id => ({ id, label: t(`wellbeing:style.${id}`) })),
            },
            { id: "sound", name: t("wellbeing:sound.name"), type: PreferenceType.SWITCH, default: false },
            {
                id: "dailyLimit", name: t("wellbeing:dailyLimit.name"), description: t("wellbeing:dailyLimit.description"), type: PreferenceType.DROPDOWN, default: "0",
                options: LIMITS.map(id => ({ id, label: id === "0" ? t("wellbeing:dailyLimit.none") : t("wellbeing:dailyLimit.hours", { count: Number(id) }) })),
            },
        ],
    };
}
