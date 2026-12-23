import * as React from "react";
import { Box, ButtonBase, createTheme, Link, Typography } from "@mui/material";
import { Palette, Person, Translate } from "@mui/icons-material";
import {
    applyTheme, contributionsTo, CustomPreferenceProps, i18n, languageList, PreferenceGroup, PreferenceType, Shape, ShapeName, UserTheme,
} from "@sage/frontend";
import Account, { Profile } from "./Account";

export function profileGroup(): PreferenceGroup {
    const { t } = i18n;
    return {
        groupId: "profile",
        name: t("preferences:profile.name"),
        icon: <Person />,
        preferences: [
            { id: "profile", name: "", type: PreferenceType.CUSTOM, bare: true, render: () => <Profile /> },
            { id: "account", name: "", type: PreferenceType.CUSTOM, bare: true, render: () => <Account /> },
        ],
    };
}

const SWATCHES: ShapeName[] = ["cookie9", "clover", "cookie4", "sunny", "flower", "cookie6"];

function ThemePicker({ getValue, setValue }: CustomPreferenceProps): JSX.Element {
    const themes = [{ id: "sage", label: i18n.t("preferences:appearance.theme.sage") as string }, ...contributionsTo("theme").map(theme => ({ id: theme.id, label: theme.label() }))];
    return <Box role="group" aria-label={i18n.t("preferences:appearance.theme.name")} sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        {themes.map((theme, i) => {
            const { primary } = createTheme(UserTheme({ userPreviewThemePrefKey: theme.id, userPreviewDarkModePref: null })).palette;
            const chosen = getValue() === theme.id;
            return <ButtonBase key={theme.id} className="shape-hover" aria-pressed={chosen} onClick={() => setValue(theme.id)}
                sx={{ width: "7.5rem", p: 1.5, gap: 1, borderRadius: "1.25rem", flexDirection: "column", border: 2, borderColor: chosen ? "primary.main" : "transparent" }}>
                <Shape shape={SWATCHES[i % SWATCHES.length]} hover="cookie12" size={56} sx={{ bgcolor: primary.main }} />
                <Typography variant="body2">{theme.label}</Typography>
            </ButtonBase>;
        })}
    </Box>;
}

export function appearanceGroup(): PreferenceGroup {
    const { t } = i18n;
    const onChange = () => applyTheme(UserTheme());
    return {
        groupId: "appearance",
        name: t("preferences:appearance.name"),
        icon: <Palette />,
        preferences: [
            { id: "theme", name: t("preferences:appearance.theme.name"), type: PreferenceType.CUSTOM, default: "sage", onChange, render: props => <ThemePicker {...props} /> },
            {
                id: "themeVariant", name: t("preferences:appearance.themeVariant.name"), type: PreferenceType.RADIO, default: "system", onChange,
                options: ["system", "light", "dark"].map(id => ({ id, label: t(`preferences:appearance.themeVariant.${id}`) })),
            },
        ],
    };
}

export function generalGroup(): PreferenceGroup {
    const { t } = i18n;
    return {
        groupId: "general",
        name: t("preferences:general.name"),
        icon: <Translate />,
        preferences: [
            {
                id: "locale", name: t("preferences:general.locale.name"), type: PreferenceType.DROPDOWN, default: i18n.language,
                options: languageList.map(l => ({ id: l.code, label: l.name })),
                onChange: (code: string) => { i18n.changeLanguage(code); },
            },
            {
                id: "translate", name: "", type: PreferenceType.CUSTOM, bare: true,
                render: () => <Link href={t("selectorHelpLink")} target="_blank" rel="noopener noreferrer">{t("selectorHelpNote")}</Link>,
            },
        ],
    };
}
