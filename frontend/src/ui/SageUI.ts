import { Component } from "react";
import { createTheme } from "@mui/material/styles";
import { getTheme } from "./Themes";
import Sage from "../App";
import { SnackbarHandler } from "./components/SnackbarHandler";
import { OptionsObject } from "notistack";
import { MessageBoxProps } from "./dialogs/MessageBox";
import { LocalisedButtons } from "./LocalisedButtons";
import i18n from "../i18n";
import { Howl } from "howler";

/**
 * The Sage UI controller. Just a container class for a lot of UI features.
 **/

// For intelisense
export type SageUISounds =
    "dong" |
    "dinkdink" |
    "urgentdinkdink" |
    "notpermitted" |
    "plink" |
    "tick" |
    "success" |
    "info" |
    "infolite" |
    "fail" |
    "lowplink" |
    "good" |
    "newthing" |
    "bleepbloop" |
    "doop" |
    "cough"

export const SageUISoundRecord: Record<SageUISounds, [number, number]> = {
    dong: [0, 3690],
    dinkdink: [3711, 1226],
    urgentdinkdink: [4937, 1764],
    notpermitted: [6884, 562],
    plink: [7537, 227],
    tick: [7831, 89],
    success: [8213, 378],
    info: [8606, 388],
    infolite: [9025, 315],
    fail: [9419, 323],
    lowplink: [9771, 238],
    good: [10023, 285],
    newthing: [10338, 1213],
    bleepbloop: [12716, 429],
    doop: [13318, 336],
    cough: [13968, 586],
};


export default class SageUI {

    // This plays sounds using howler. Use the wrapper to respect user preference.
    static SageSoundProvider = new Howl({
        src: ["/sound/sage.wav"],
        preload: true,
        sprite: SageUISoundRecord
    });

    static playSound(sound: SageUISounds): void {
        // Todo: Add check for sound preference
        this.SageSoundProvider.play(sound);
    }


    static snackbarHandler: Component;

    static showSnackbar(text: string, options: OptionsObject): void {
        (SageUI.snackbarHandler as SnackbarHandler)
            .showSnackbar(text, options);
    }

    static openPreferences(page = ""): void {
        Sage.SG.preferencesOpen.set({ page });
    }

    // Get how the current user is referred to in the UI
    // Nickname (if set) or username
    static getUserRef(): string {
        if (Sage.SG.CurrentUser === null) return "";
        return (Sage.SG.CurrentProfile.profile && Sage.SG.CurrentProfile.profile.nickname) || Sage.SG.CurrentUser.username.split(":")[1];
    }

    // Show a very basic alert box with a message and specifed buttons (just OK if not specified)
    static showAlertBox(message: string, title?: string, buttonText?: string[]): Promise<string> {
        const localButtons = LocalisedButtons();
        return new Promise(resolve => {
            const props: MessageBoxProps = {
                title: title || "Alert",
                message: message,
                buttons: (buttonText || [localButtons.OK]).map(label => ({ label, onClick: close => { close(); resolve(label); } })),

                open: true,
                onClose: () => {
                    // Do nothing
                }
            };
            Sage.SG.MsgBoxQueue.enqueueMessageBox(props);
        });
    }

    // Show an alert box that asks the user if they want to log out.
    static async confirmLogout(): Promise<void> {
        const lB = LocalisedButtons();
        const result = await SageUI.showAlertBox(
            i18n.t("login:confirmLogout.text"),
            i18n.t("login:confirmLogout.title", { user: Sage.SG.CurrentUser.username }),
            [lB.CANCEL, lB.LOGOUT]
        );
        if (result === lB.LOGOUT) window.location.href = "/api/logout";
    }

    /**
     * Grabs all Material UI theme values, and drops them into the CSS as usable
     * CSS variables.
     **/
    static injectTheme(): void {
        const muiTheme = createTheme(getTheme(Sage.SG.state.theme));
        const getValues = (prefix: string, object: Record<string, any>, options: {
            numberUnits: "raw" | "ms" | "s" | "px" | "vh" | "vw" | "vmin" | "vmax" | "em" | "rem"
        } = {
            numberUnits: "raw"
        }): Record<string, any> => {
            let foundValues: Record<string, any> = {};
            for (const [key, value] of Object.entries(object)) {
                if (typeof value === "object") {
                    foundValues = Object.assign(
                        foundValues,
                        getValues(prefix + "-" + key, value, options)
                    );
                } else if (typeof value === "number") {
                    foundValues[prefix + "-" + key] =
                        (options.numberUnits === "raw" ? value : `${value}${options.numberUnits}`);
                } else if (typeof value === "string") {
                    foundValues[prefix + "-" + key] = value;
                }
            }
            return foundValues;
        };
        let styleVariables = "";
        for (const [key, value] of Object.entries(getValues("--sage", muiTheme.palette)))
            styleVariables = styleVariables + `${key}: ${value};`;
        for (const [key, value] of
            Object.entries(getValues("--sage-transition", muiTheme.transitions, { numberUnits: "ms" })))
            styleVariables = styleVariables + `${key}: ${value};`;
        document.getElementById("sage-style").innerHTML = `:root{${styleVariables}}`;
    }

}