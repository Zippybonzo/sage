import {
    argbFromHex,
    DynamicScheme,
    Hct,
    hexFromArgb,
    MaterialDynamicColors,
    SchemeContent,
    SchemeMonochrome,
} from "@material/material-color-utilities";
import { createTheme, Theme as MUITheme, ThemeOptions } from "@mui/material/styles";
import Sage from "../App";
import { m3Components, m3Typography } from "./Material3";

const roles = [
    "primary", "onPrimary", "primaryContainer", "onPrimaryContainer",
    "secondary", "onSecondary", "secondaryContainer", "onSecondaryContainer",
    "tertiary", "onTertiary", "error", "onError",
    "surface", "onSurface", "onSurfaceVariant",
    "surfaceContainerLow", "surfaceContainer", "surfaceContainerHigh", "surfaceContainerHighest",
    "inverseSurface", "inverseOnSurface", "outline", "outlineVariant",
] as const;

export type M3Palette = Record<typeof roles[number] | "primaryText", string>;

declare module "@mui/material/styles" {
    interface Palette {
        m3: M3Palette;
    }
    interface PaletteOptions {
        m3?: M3Palette;
    }
}

interface ThemeSpec {
    seed: string;
    Scheme?: new (source: Hct, isDark: boolean, contrastLevel: number) => DynamicScheme;
    fill?: { main: string, contrastText: string };
    fontFamily?: string;
}

function m3Theme({ seed, Scheme = SchemeContent, fill, fontFamily }: ThemeSpec, mode: "light" | "dark"): ThemeOptions {
    const scheme = new Scheme(Hct.fromInt(argbFromHex(seed)), mode === "dark", 0);
    const m3 = Object.fromEntries(roles.map(role => [
        role, hexFromArgb(MaterialDynamicColors[role].getArgb(scheme)),
    ])) as M3Palette;

    m3.primaryText = m3.primary;
    if (fill) {
        m3.primary = fill.main;
        m3.onPrimary = fill.contrastText;
        m3.primaryContainer = fill.main;
        m3.onPrimaryContainer = fill.contrastText;
    }

    return {
        palette: {
            mode,
            primary: { main: m3.primary, contrastText: m3.onPrimary },
            secondary: { main: m3.secondary, contrastText: m3.onSecondary },
            error: { main: m3.error, contrastText: m3.onError },
            background: { default: m3.surface, paper: m3.surfaceContainerLow },
            text: { primary: m3.onSurface, secondary: m3.onSurfaceVariant },
            divider: m3.outlineVariant,
            m3,
        },
        shape: { borderRadius: 12 },
        typography: m3Typography(fontFamily),
        components: m3Components,
    };
}

// Index 0 = Light, index 1 = Dark
const bothModes = (light: ThemeSpec, dark: ThemeSpec = light): ThemeOptions[] =>
    [m3Theme(light, "light"), m3Theme(dark, "dark")];

// Default theme
export const SageTheme = bothModes({ seed: "#94b346" });

export const TeyoraYellowTheme = bothModes(
    { seed: "#ffca28", fill: { main: "#ffca28", contrastText: "#000000" } },
    { seed: "#ffc107", fill: { main: "#ffc107", contrastText: "#000000" } },
);

export const MonotoneTheme = bothModes(
    { seed: "#000000", Scheme: SchemeMonochrome, fontFamily: "Times New Roman" },
);

export const RedWarningTheme = bothModes(
    { seed: "#d32f2f", fill: { main: "#d32f2f", contrastText: "#ffffff" } },
);

const themes: Record<string, ThemeOptions[]> = {
    "sage": SageTheme,
    "teyora": TeyoraYellowTheme,
    "monotone": MonotoneTheme,
    "redwarning": RedWarningTheme,
};

// Sets the theme to light or dark based on what the browser prefers
// We also provide preview options here to allow users to preview themes before applying them
export const UserTheme = (previewOptions?: {
    userPreviewThemePrefKey: string | null,
    userPreviewDarkModePref: string | null,
}): ThemeOptions => {
    const { PreferencesManager } = Sage.SG;
    const userThemePrefKey: string = previewOptions?.userPreviewThemePrefKey
        || PreferencesManager.getPreference("appearance/theme", "sage");
    const userDarkModePref = previewOptions?.userPreviewDarkModePref
        || PreferencesManager.getPreference("appearance/themeVariant", "system");

    const systemPrefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;

    const UserThemePref: ThemeOptions[] = themes[userThemePrefKey] || SageTheme;

    if (userDarkModePref === "system") {
        return systemPrefersDark ? UserThemePref[1] : UserThemePref[0];
    } else {
        return userDarkModePref === "dark" ? UserThemePref[1] : UserThemePref[0];
    }
};

// Todo: Swap for user preference for this workspace
export function getTheme(theme: ThemeOptions): MUITheme {
    return createTheme(theme);
}
