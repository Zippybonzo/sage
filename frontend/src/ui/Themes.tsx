import {createTheme, ThemeOptions, Theme as MUITheme} from "@material-ui/core/styles";

export const LightTheme : ThemeOptions = {
    /* YellowxGrey Teyora themes (default) - see https://material.io/resources/color */
    palette: {
        type: "light",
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
        type: "light",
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
        type: "light",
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
        type: "dark",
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

export const DefaultTheme = Theme.DarkTheme;

export default Theme;

// Todo: Swap for user preference for this workspace
export function getTheme(theme : Theme) : MUITheme {
    switch (theme) {
        case Theme.LightTheme:
            return createTheme(LightTheme);
        case Theme.DarkTheme:
            return createTheme(DarkTheme);
        default:
            return createTheme(DarkTheme);
    }
} 