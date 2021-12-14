import {Component} from "react";
import {createTheme} from "@material-ui/core/styles";
import {getTheme} from "./Themes";
import Teyora from "../App";
import {SnackbarHandler} from "./components/SnackbarHandler";
import {OptionsObject} from "notistack";
import MessageBox, { MessageBoxProps } from "./dialogs/MessageBox";

/**
 * The Teyora UI controller. Just a container class for a lot of UI features.
 **/
export default class TeyoraUI {

    static snackbarHandler : Component;

    static showSnackbar(text : string, options: OptionsObject) : void {
        (TeyoraUI.snackbarHandler as SnackbarHandler)
            .showSnackbar(text, options);
    }

    static messageBoxQueue : MessageBoxProps[] = [];

    /* A static function which opens a new MessageBox with the given properties */
    static openMessageBox(props: MessageBoxProps) : void {
        // Add message box to the queue
        TeyoraUI.messageBoxQueue.push(props);
        // If there is only one message box in the queue, show it
        if (TeyoraUI.messageBoxQueue.length === 1)
            TeyoraUI.showMessageBox();
        
    }

    // Shows the next message box in the queue
    static showMessageBox() : void {
        // If there is no message box in the queue, do nothing
        if (TeyoraUI.messageBoxQueue.length === 0)
            return;
        // Get the first message box in the queue
        const props = TeyoraUI.messageBoxQueue[0];
        // Remove the message box from the queue
        TeyoraUI.messageBoxQueue.shift();
        // Show the message box
        // todo
    }

    /**
     * Grabs all Material UI theme values, and drops them into the CSS as usable
     * CSS variables.
     **/
    static injectTheme() : void {
        const muiTheme = createTheme(getTheme(Teyora.TY.state.theme));
        const getValues = (prefix : string, object : Record<string, any>, options : {
            numberUnits: "raw" | "ms" | "s" | "px" | "vh" | "vw" | "vmin" | "vmax" | "em" | "rem"
        } = {
            numberUnits: "raw"
        }) : Record<string, any> => {
            let foundValues : Record<string, any> = {};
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
        for (const [key, value] of Object.entries(getValues("--TY", muiTheme.palette)))
            styleVariables = styleVariables + `${key}: ${value};`;
        for (const [key, value] of
            Object.entries(getValues("--TY-transition", muiTheme.transitions, {numberUnits: "ms"})))
            styleVariables = styleVariables + `${key}: ${value};`;
        document.getElementById("Teyora-style").innerHTML = `:root{${styleVariables}}`;
    }

}