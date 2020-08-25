import {createMuiTheme, ThemeOptions, Theme as MUITheme} from "@material-ui/core/styles";

export const LightTheme : ThemeOptions = {
    /* haven't done anything yet. so... */
    palette: {
        type: "light",
        primary: {
            light: "#ff5131",
            main: "#d50000",
            dark: "#9b0000",
            contrastText: "#fff"
        },
        secondary: {
            light: "#67daff",
            main: "#01a9f4",
            dark: "#007ac1",
            contrastText: "#fff"
        }
    }
};

export const DarkTheme : ThemeOptions = {
    palette: {
        type: "dark",
        primary: {
            light: "#6d6d6d",
            main: "#424242",
            dark: "#1b1b1b",
            contrastText: "#fff"
        }
    }
};

enum Theme {
    LightTheme,
    DarkTheme
}

export const DefaultTheme = Theme.LightTheme;

export default Theme;

export function getTheme(theme : Theme) : MUITheme {
    switch (theme) {
        case Theme.LightTheme:
            return createMuiTheme(LightTheme);
        case Theme.DarkTheme:
            return createMuiTheme(DarkTheme);
    }
}

export function adjustLuminosity(colorCode : string, percentage : number) : string {
    let usePound = false;

    if (colorCode[0] == "#") {
        colorCode = colorCode.slice(1);
        usePound = true;
    }

    const num = parseInt(colorCode, 16);

    let r = (num >> 16) + (255 * percentage);

    if (r > 255) {
        r = 255;
    } else if (r < 0) {
        r = 0;
    }

    let b = ((num >> 8) & 0x00FF) + (255 * percentage);

    if (b > 255) {
        b = 255;
    } else if (b < 0) {
        b = 0;
    }

    let g = (num & 0x0000FF) + (255 * percentage);

    if (g > 255) {
        g = 255;
    } else if (g < 0) {
        g = 0;
    }

    return (usePound ? "#" : "") + (g | (b << 8) | (r << 16)).toString(16);
}