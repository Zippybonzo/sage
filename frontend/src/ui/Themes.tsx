import {createMuiTheme, ThemeOptions, Theme as MUITheme} from "@material-ui/core/styles";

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

export function getTheme(theme : Theme) : MUITheme {
    switch (theme) {
        case Theme.LightTheme:
            return createMuiTheme(LightTheme);
        case Theme.DarkTheme:
            return createMuiTheme(DarkTheme);
    }
}