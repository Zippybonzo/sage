import { Box, Chip, MenuItem, Switch, TextField, Typography } from "@mui/material";
import * as React from "react";
import Sage from "../../../App";

export enum PreferenceType {
    RADIO = "radio",
    DROPDOWN = "select",
    SWITCH = "switch",
    CUSTOM = "custom",
}

export interface CustomPreferenceProps {
    // eslint-disable-next-line no-unused-vars
    setValue: (value: any) => void;
    getValue: () => any;
}

export interface Preference {
    id: string;
    name: string;
    description?: string;
    type: PreferenceType;
    default?: any;
    options?: { id: string, label: string }[];
    bare?: boolean;
    // eslint-disable-next-line no-unused-vars
    validate?: (value: any) => string | false; // Return an error message if the value is invalid
    // eslint-disable-next-line no-unused-vars
    onChange?: (value: any) => void; // After it is set
    // eslint-disable-next-line no-unused-vars
    render?: (props: CustomPreferenceProps) => JSX.Element; // For custom preferences
}

export interface PreferenceGroup {
    // The ID of the preference group (such as general, appearance, etc)
    groupId: string;
    name: string;
    icon?: React.ReactNode;
    preferences: Preference[];
}

export function RenderPreference({ pref, prefGroupId }: { pref: Preference, prefGroupId: string }): JSX.Element {
    const manager = Sage.SG.PreferencesManager;
    const key = `${prefGroupId}/${pref.id}`;
    manager.changes.useValue();
    const [error, setError] = React.useState("");
    const value = manager.getPreference(key, pref.default);
    const options = pref.options ?? [];

    const setValue = (next: any) => {
        const problem = pref.validate?.(next);
        setError(problem || "");
        if (problem) return;
        manager.setPreference(key, next);
        manager.saveSoon();
        pref.onChange?.(next);
    };

    const custom = pref.type === PreferenceType.CUSTOM && pref.render({ setValue, getValue: () => value });
    if (pref.bare) return <>{custom}</>;

    const [on, off] = options.length === 2 ? [options[0].id, options[1].id] : [true, false];
    return <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 3, rowGap: 1.5, py: 2, "&:first-of-type": { pt: 0 }, "&:last-of-type": { pb: 0 } }}>
        <Box sx={{ flex: "1 1 18rem" }}>
            <Typography sx={{ fontWeight: 600 }} id={`pref-${key}`}>{pref.name}</Typography>
            {pref.description && <Typography variant="body2" color="text.secondary">{pref.description}</Typography>}
        </Box>
        {pref.type === PreferenceType.SWITCH && <Switch checked={value === on} inputProps={{ "aria-labelledby": `pref-${key}` }} onChange={(_, checked) => setValue(checked ? on : off)} />}
        {pref.type === PreferenceType.DROPDOWN && <TextField select size="small" sx={{ minWidth: "13rem" }} value={options.some(o => o.id === value) ? value : ""}
            SelectProps={{ SelectDisplayProps: { "aria-labelledby": `pref-${key}` } }} onChange={e => setValue(e.target.value)}>
            {options.map(o => <MenuItem key={o.id} value={o.id}>{o.label}</MenuItem>)}
        </TextField>}
        {pref.type === PreferenceType.RADIO && <Box role="group" aria-labelledby={`pref-${key}`} sx={{ flexBasis: "100%", display: "flex", flexWrap: "wrap", gap: 1 }}>
            {options.map(o => <Chip key={o.id} label={o.label} aria-pressed={value === o.id} color={value === o.id ? "primary" : "default"} onClick={() => setValue(o.id)} />)}
        </Box>}
        {custom && <Box sx={{ flexBasis: "100%" }}>{custom}</Box>}
        {error && <Typography variant="body2" color="error" role="alert" sx={{ flexBasis: "100%" }}>{error}</Typography>}
    </Box>;
}
