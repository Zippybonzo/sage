import { ThemeOptions, Theme } from "@mui/material/styles";
import "@fontsource-variable/roboto-flex";

const spatial = "350ms cubic-bezier(0.42, 1.67, 0.21, 0.9)";
const effects = "200ms cubic-bezier(0.34, 0.8, 0.34, 1)";
const springy = [
    `border-radius ${spatial}`,
    `transform ${spatial}`,
    `background-color ${effects}`,
    `box-shadow ${effects}`,
    `color ${effects}`,
    `border-color ${effects}`,
].join(", ");

const pill = 9999;

export function m3Typography(fontFamily = "'Roboto Flex Variable', Roboto, sans-serif"): ThemeOptions["typography"] {
    const headline = { fontWeight: 600, letterSpacing: "-0.01em" };
    return {
        fontFamily,
        h1: headline,
        h2: headline,
        h3: headline,
        h4: headline,
        h5: headline,
        h6: { fontWeight: 600, letterSpacing: 0 },
        button: { fontWeight: 600, letterSpacing: "0.01em", textTransform: "none" },
    };
}

const m3 = (theme: Theme) => theme.palette.m3;

const onInverse = ({ palette }: Theme, color: "warning" | "info" | "success") => palette.mode === "light" ? palette[color].light : palette[color].dark;

const snackbars = (theme: Theme) => ({
    "body .SnackbarItem-contentRoot.SnackbarItem-contentRoot": {
        ...theme.typography.body2,
        minHeight: 48,
        maxWidth: 672,
        padding: "6px 8px 6px 16px",
        borderRadius: 12,
        flexWrap: "nowrap" as const,
        backgroundColor: m3(theme).inverseSurface,
        color: m3(theme).inverseOnSurface,
        boxShadow: theme.shadows[3],
        [theme.breakpoints.up("sm")]: { minWidth: 344 },
    },
    "body .SnackbarItem-message.SnackbarItem-message": { padding: "8px 8px 8px 0", gap: 12, minWidth: 0, "& > svg": { flexShrink: 0, margin: 0 } },
    "body .SnackbarItem-action.SnackbarItem-action": {
        marginRight: 0, paddingLeft: 8, flexShrink: 0,
        "& .MuiButtonBase-root": { color: m3(theme).inversePrimary },
    },
    ".SnackbarItem-variantSuccess .SnackbarItem-message > svg": { color: onInverse(theme, "success") },
    ".SnackbarItem-variantInfo .SnackbarItem-message > svg": { color: onInverse(theme, "info") },
    ".SnackbarItem-variantWarning .SnackbarItem-message > svg": { color: onInverse(theme, "warning") },
    ".SnackbarItem-variantError .SnackbarItem-message > svg": { color: m3(theme).errorContainer },
});

const readablePrimary = (state: string) => ({
    styleOverrides: { root: ({ theme }: { theme: Theme }) => ({ [state]: { color: m3(theme).primaryText } }) },
});

export const m3Components: ThemeOptions["components"] = {
    MuiCssBaseline: {
        styleOverrides: (theme: Theme) => ({
            "@media (prefers-reduced-motion: reduce)": {
                "*, *::before, *::after": {
                    transitionDuration: "1ms !important",
                },
            },
            ...snackbars(theme),
        }),
    },

    MuiButtonBase: {
        styleOverrides: { root: { transition: springy } },
    },
    MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
            root: {
                borderRadius: pill,
                minHeight: 40,
                paddingInline: 24,
                transition: springy,
                "&:active": { borderRadius: 12 },
            },
            sizeSmall: { minHeight: 32, paddingInline: 16 },
            sizeLarge: { minHeight: 56, paddingInline: 32, fontSize: "1rem" },
            text: ({ theme, ownerState }) => ({
                paddingInline: 16,
                ...(ownerState.color === "primary" && { color: m3(theme).primaryText }),
            }),
            outlined: ({ theme, ownerState }) => ({
                ...(ownerState.color === "primary" && {
                    color: m3(theme).primaryText,
                    borderColor: m3(theme).outline,
                }),
            }),
        },
    },
    MuiIconButton: {
        styleOverrides: {
            root: { transition: springy, "&:active": { borderRadius: 12 } },
        },
    },
    MuiFab: {
        styleOverrides: {
            root: { borderRadius: 16, transition: springy, "&:active": { borderRadius: 10 } },
            extended: { borderRadius: 16 },
        },
    },

    MuiAppBar: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
            root: ({ theme }) => ({
                backgroundImage: "none",
                backgroundColor: m3(theme).primaryContainer,
                color: m3(theme).onPrimaryContainer,
            }),
        },
    },

    MuiPaper: {
        styleOverrides: { root: { backgroundImage: "none" } },
    },
    MuiCard: {
        styleOverrides: { root: { borderRadius: 24 } },
    },
    MuiDialog: {
        styleOverrides: {
            paper: ({ theme, ownerState }) => ({
                backgroundColor: m3(theme).surfaceContainerHigh,
                ...(!ownerState.fullScreen && {
                    borderRadius: 28,
                    [theme.breakpoints.down("sm")]: { margin: 8, maxHeight: "calc(100% - 16px)", ...(ownerState.fullWidth && { width: "calc(100% - 16px)" }) },
                }),
            }),
        },
    },
    MuiDialogActions: {
        styleOverrides: { root: { padding: "16px 24px 24px" } },
    },
    MuiAccordion: {
        styleOverrides: { rounded: { borderRadius: 16, "&:first-of-type, &:last-of-type": { borderRadius: 16 } } },
    },
    MuiAlert: {
        styleOverrides: { root: { borderRadius: 16 } },
    },
    MuiMenu: {
        styleOverrides: {
            paper: ({ theme }) => ({ borderRadius: 16, backgroundColor: m3(theme).surfaceContainer }),
        },
    },
    MuiMenuItem: {
        styleOverrides: { root: { borderRadius: 12, marginInline: 6 } },
    },
    MuiListItemButton: {
        styleOverrides: {
            root: ({ theme }) => ({
                borderRadius: 16,
                "&.Mui-selected, &.Mui-selected:hover": {
                    backgroundColor: m3(theme).secondaryContainer,
                    color: m3(theme).onSecondaryContainer,
                },
            }),
        },
    },
    MuiTooltip: {
        styleOverrides: {
            tooltip: ({ theme }) => ({
                borderRadius: 8,
                backgroundColor: m3(theme).inverseSurface,
                color: m3(theme).inverseOnSurface,
            }),
        },
    },

    MuiOutlinedInput: {
        styleOverrides: { root: { borderRadius: 12 } },
    },
    MuiFilledInput: {
        styleOverrides: { root: { borderTopLeftRadius: 12, borderTopRightRadius: 12 } },
    },
    MuiChip: {
        styleOverrides: { root: { borderRadius: 10, fontWeight: 500 } },
    },

    MuiTabs: {
        styleOverrides: {
            indicator: ({ theme }) => ({
                height: 3,
                borderRadius: "3px 3px 0 0",
                backgroundColor: m3(theme).primaryText,
            }),
        },
    },
    MuiTab: {
        styleOverrides: {
            root: ({ theme }) => ({
                textTransform: "none",
                fontWeight: 600,
                "&.Mui-selected": { color: m3(theme).primaryText },
            }),
        },
    },

    MuiRadio: readablePrimary("&.Mui-checked"),
    MuiCheckbox: readablePrimary("&.Mui-checked"),
    MuiFormLabel: readablePrimary("&.Mui-focused"),

    MuiLinearProgress: {
        styleOverrides: { root: { height: 8, borderRadius: pill }, bar: { borderRadius: pill } },
    },

    MuiSwitch: {
        styleOverrides: {
            root: { width: 52, height: 32, padding: 0, margin: "0 8px", overflow: "visible" },
            switchBase: ({ theme }) => ({
                padding: 4,
                "&.Mui-checked": {
                    transform: "translateX(20px)",
                    color: m3(theme).onPrimary,
                    "& .MuiSwitch-thumb": { transform: "scale(1)" },
                    "& + .MuiSwitch-track": {
                        opacity: 1,
                        backgroundColor: m3(theme).primary,
                        borderColor: m3(theme).primary,
                    },
                },
            }),
            thumb: ({ theme }) => ({
                width: 24,
                height: 24,
                boxShadow: "none",
                transform: "scale(0.67)",
                transition: springy,
                backgroundColor: "currentColor",
                color: "inherit",
                ".Mui-checked &": { color: m3(theme).onPrimary },
            }),
            track: ({ theme }) => ({
                borderRadius: pill,
                opacity: 1,
                boxSizing: "border-box",
                backgroundColor: m3(theme).surfaceContainerHighest,
                border: `2px solid ${m3(theme).outline}`,
            }),
            colorPrimary: ({ theme }) => ({ color: m3(theme).outline }),
            colorSecondary: ({ theme }) => ({ color: m3(theme).outline }),
        },
    },
};
