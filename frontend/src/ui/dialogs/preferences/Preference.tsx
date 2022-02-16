/* eslint-disable no-unused-vars */
// Settings for preferences dialog, these are purely visual
import { HelpOutline } from "@mui/icons-material";
import { IconButton, Popover, Stack, Typography } from "@mui/material";
import { Box } from "@mui/system";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { LocalisedButtons } from "../../LocalisedButtons";
import TeyoraUI from "../../TeyoraUI";

export enum PreferenceType {
    RADIO = "radio",
    CHECKBOX = "checkbox",
    TEXT = "text",
    NUMBER = "number",
    DROPDOWN = "select",
    CUSTOM = "custom",
}

export interface RadioOrCheckboxOption {
    label: string;
    id: string;
    disabled?: boolean;
}

export interface DropdownOption {
    label: string;
    id: string;
}

export interface CustomPreferenceProps {
    // eslint-disable-next-line no-unused-vars
    setValue: (value: any) => void;
    getValue: () => any;
}

export interface Preference {
    // The ID of the preference
    id: string;
    // The name of the preference
    name: string;
    // The description of the preference
    description: string;
    // The type of the preference
    type: PreferenceType;
    // The default value of the preference
    default: any;

    // The options for the preference (if it is a dropdown, radio, or checkbox)
    options?: RadioOrCheckboxOption[] | DropdownOption[];

    // eslint-disable-next-line no-unused-vars
    validate?: (value: any) => string | false; // Return an error message if the value is invalid

    // For custom preferences, this is the component to render
    render?: () => JSX.Element;

}

export interface PreferenceGroup {
    // The ID of the preference group (such as general, appearance, etc)
    groupId: string;

    // The name of the preference group 
    name: string;

    // The description of the preference group
    description: string;

    // The preferences in this group
    preferences: Preference[];
}

export function RenderPreference(props: {pref: Preference}) {
    const { t } = useTranslation();
    const lB = LocalisedButtons();
    const [anchorEl, setAnchorEl] = React.useState<HTMLButtonElement | null>(null);
    return (
        <div>
            <Stack direction={"row"}>
                <Typography variant="h6">{props.pref.name}</Typography>
                <IconButton size="small" onClick={e => {
                    setAnchorEl(e.currentTarget);
                }}>
                    <HelpOutline fontSize="small" />
                </IconButton>
                <Popover
                    open={Boolean(anchorEl)}
                    anchorEl={anchorEl}
                    onClose={() => {setAnchorEl(null);}}
                    anchorOrigin={{
                        vertical: "bottom",
                        horizontal: "left",
                    }}
                >
                    <Typography sx={{ p: 2, maxWidth: "20vw" }}>{props.pref.description}</Typography>
                </Popover>
            </Stack>

            {props.pref.render ? props.pref.render() : null}
        </div>
    );
}