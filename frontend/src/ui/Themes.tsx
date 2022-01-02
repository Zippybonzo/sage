import {createTheme, ThemeOptions, Theme as MUITheme, adaptV4Theme} from "@mui/material/styles";

export const LightTheme : ThemeOptions = {
    /* YellowxGrey Teyora themes (default) - see https://material.io/resources/color */
    palette: {
        mode: "light",
        primary: { // Yellow
            light: "#fffd61",
            main: "#ffca28",
            dark: "#c79a00",
            contrastText: "#000"
        },
        secondary: { // Blue-grey
            light: "#718792",
            main: "#455a64",
            dark: "#1c313a",
            contrastText: "#fff"
        }
    }
};

// A light theme with a red primary color and a pink secondary color
export const LightThemePink : ThemeOptions = {
    palette: {
        mode: "light",
        primary: {
            light: "#ff7961",
            main: "#f44336",
            dark: "#ba000d",
            contrastText: "#fff"
        },
        secondary: {
            light: "#ff4081",
            main: "#e91e63",
            dark: "#9b0007",
            contrastText: "#000"
        }
    }
};

// A light theme that uses a random primary and secondary color
export const LightThemeRandom : ThemeOptions = {
    palette: {
        mode: "light",
        primary: {
            light: "#" + Math.floor(Math.random() * 16777215).toString(16),
            main: "#" + Math.floor(Math.random() * 16777215).toString(16),
            dark: "#" + Math.floor(Math.random() * 16777215).toString(16),
            contrastText: "#000"
        },
        secondary: {
            light: "#" + Math.floor(Math.random() * 16777215).toString(16),
            main: "#" + Math.floor(Math.random() * 16777215).toString(16),
            dark: "#" + Math.floor(Math.random() * 16777215).toString(16),
            contrastText: "#fff"
        }
    }
};

export const DarkTheme : ThemeOptions = {
    palette: {
        mode: "dark",
        primary: { // Yellow
            light: "#fffd61",
            main: "#ffca28",
            dark: "#c79a00",
            contrastText: "#000"
        },
        secondary: { // Blue-grey
            light: "#718792",
            main: "#455a64",
            dark: "#1c313a",
            contrastText: "#fff"
        }
    }
};

enum Theme {
    LightTheme,
    DarkTheme
}

// Sets the theme to light or dark based on what the browser prefers
export const DefaultTheme = (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? Theme.DarkTheme : Theme.LightTheme;

export default Theme;

// Todo: Swap for user preference for this workspace
export function getTheme(theme : Theme) : MUITheme {
    switch (theme) {
        case Theme.LightTheme:
            return createTheme(adaptV4Theme(LightTheme));
        case Theme.DarkTheme:
            return createTheme(adaptV4Theme(DarkTheme));
        default:
            return createTheme(adaptV4Theme(DarkTheme));
    }
} 