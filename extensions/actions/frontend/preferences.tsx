import * as React from "react";
import { Visibility } from "@mui/icons-material";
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
