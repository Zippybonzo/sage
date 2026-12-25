import * as React from "react";
import { Slider } from "@mui/material";
import { Timer, Visibility } from "@mui/icons-material";
import { can, i18n, PreferenceGroup, preferences, PreferenceType } from "@sage/frontend";
import { ActionID, WATCH_CHOICES } from "../shared";

const SETTING: Partial<Record<ActionID, string>> = { warn: "watchWarned", rollback: "watchReverted", undo: "watchReverted" };

export function watchlistFor(action: ActionID): string | undefined {
    const id = SETTING[action];
    return id && preferences().getPreference(`watchlist/${id}`, WATCH_CHOICES[0]);
}

export function watchlistGroup(): PreferenceGroup | null {
    if (!can("actions.use")) return null;
    const { t } = i18n;
    const choice = (id: string) => ({
        id, name: t(`actions:watchlist.${id}`), type: PreferenceType.RADIO, default: WATCH_CHOICES[0],
        options: WATCH_CHOICES.map(value => ({ id: value, label: t(`actions:watchlist.choices.${value}`) })),
    });
    return { groupId: "watchlist", name: t("actions:watchlist.title"), icon: <Visibility />, preferences: [choice("watchWarned"), choice("watchReverted")] };
}

const DELAY = 3;

export const delayTime = (): number => preferences().getPreference("actions/delay", "disabled") === "enabled"
    ? preferences().getPreference("actions/delaySeconds", DELAY) * 1000 : 0;

export const opensNext = (): boolean => preferences().getPreference("actions/openNext", "enabled") === "enabled";

export function actionsGroup(): PreferenceGroup | null {
    if (!can("actions.use")) return null;
    const { t } = i18n;
    const seconds = (count: number) => t("actions:delay.length", { count });
    return {
        groupId: "actions", name: t("actions:delay.title"), icon: <Timer />, preferences: [
            {
                id: "openNext", name: t("actions:openNext"), type: PreferenceType.SWITCH, default: "enabled",
                options: [{ id: "enabled", label: "" }, { id: "disabled", label: "" }],
            },
            {
                id: "delay", name: t("actions:delay.on"), description: t("actions:delay.about"), type: PreferenceType.SWITCH, default: "disabled",
                options: [{ id: "enabled", label: "" }, { id: "disabled", label: "" }],
            },
            {
                id: "delaySeconds", name: t("actions:delay.seconds"), type: PreferenceType.CUSTOM, default: DELAY,
                render: ({ getValue, setValue }) => <Slider value={getValue()} min={1} max={10} step={1} marks valueLabelDisplay="auto" valueLabelFormat={seconds}
                    getAriaValueText={seconds} aria-label={t("actions:delay.seconds")} onChange={(_, value) => setValue(value)} />,
            },
        ],
    };
}
