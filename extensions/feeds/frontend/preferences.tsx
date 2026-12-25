import { Slider } from "@mui/material";
import { Speed } from "@mui/icons-material";
import * as React from "react";
import { can, i18n, Preference, PreferenceGroup, preferences, PreferenceType } from "@sage/frontend";

export const isPrecaching = (): boolean => preferences().getPreference("performance/precache", "enabled") === "enabled";

export function performanceGroup(): PreferenceGroup {
    const { t } = i18n;
    const seconds = (ms: number) => t("feeds:preferences.seconds", { count: ms / 1000 });
    const delay = (id: string, fallback: number, validate: Preference["validate"]): Preference => ({
        id,
        name: t(`feeds:preferences.${id}.name`),
        description: t(`feeds:preferences.${id}.description`),
        type: PreferenceType.CUSTOM,
        default: fallback,
        validate,
        render: ({ getValue, setValue }) => <Slider value={getValue()} min={100} max={5000} step={100} valueLabelDisplay="auto" valueLabelFormat={seconds}
            getAriaValueText={seconds} aria-label={t(`feeds:preferences.${id}.name`)} onChange={(_, value) => setValue(value)} />,
    });

    return {
        groupId: "performance",
        name: t("feeds:preferences.name"),
        icon: <Speed />,
        preferences: [
            ...(can("preferences.advanced") ? [
                {
                    id: "feedThrottling",
                    name: t("feeds:preferences.feedThrottling.name"),
                    description: t("feeds:preferences.feedThrottling.description"),
                    type: PreferenceType.SWITCH,
                    default: "enabled",
                    options: [{ id: "enabled", label: "" }, { id: "disabled", label: "" }],
                },
                delay("feedThrottlingDelayMin", 300, value =>
                    value > preferences().getPreference("performance/feedThrottlingDelayMax", 1000) && t("feeds:preferences.feedThrottlingDelayMin.overmaxError") as string),
            ] : []),
            delay("feedThrottlingDelayMax", 1000, value =>
                value < preferences().getPreference("performance/feedThrottlingDelayMin", 300, true) && t("feeds:preferences.feedThrottlingDelayMax.underminError") as string),
            {
                id: "precache",
                name: t("feeds:preferences.precache.name"),
                description: t("feeds:preferences.precache.description"),
                type: PreferenceType.SWITCH,
                default: "enabled",
                options: [{ id: "enabled", label: "" }, { id: "disabled", label: "" }],
            },
        ],
    };
}
