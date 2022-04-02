// Loads and handles feed extensions
// Feed extensions are modules

import Teyora from "../../App";
import TeyoraUI from "../../ui/TeyoraUI";
import FeedEdit from "../../ui/workspace/patrol/feeddrawer/FeedEdit";
import { TeyoraPatrol } from "../../ui/workspace/patrol/TeyoraPatrol";
import i18n from "../../i18n";
import * as MUI from "@mui/material"; // For UI components

export interface iFeedExtension {
    // Passed through args
    Teyora: Teyora;
    TeyoraUI: TeyoraUI;
    TeyoraPatrol: TeyoraPatrol;
    MUI: typeof MUI;
    ExtensionFail: (message: string) => void;

    // Extension specific
    ActiveWikis: string[];
    NewFeedEdit: (edit: FeedEdit) => void;

    init: () => Promise<void>;
}

export default class FeedExtension {
    public extensionID: string;
    public extensionName: string;
    public activeWikis: string[] = [];
    public associatedFeeds: string[] = [];
    public extension: iFeedExtension;

    private enquedEdits: FeedEdit[] = [];

    constructor(extensionID: string, extensionName: string, activeWikis: string[], associatedFeeds: string[]) {
        this.extensionID = extensionID;
        this.activeWikis = activeWikis;
        this.associatedFeeds = associatedFeeds;
        this.extensionName = extensionName;
    }

    public async init() {
        const { t } = i18n;
        // TODO: Impliment caching
        // Import extension class
        const extensionModule = await import(/* webpackIgnore: true */ `/extensions/${this.extensionID}.mjs`);
        // Create a new extension instance
        // Requires Teyora, TeyoraUI, TeyoraPatrol
        this.extension = new extensionModule.default({
            Teyora,
            TeyoraUI,
            TeyoraPatrol,
            MUI,
            ActiveWikis: this.activeWikis,
        });

        this.extension.ExtensionFail = (message: string) => {
            TeyoraUI.showSnackbar(t("errors:extensionfail", { extension: this.extensionName, message }), {
                variant: "error",
                title: t("errors:extensionfailTitle"),
            });

        };

        this.extension.NewFeedEdit = (edit: FeedEdit) => {
            // Add to enqued edits
            this.enquedEdits.push(edit);
        };



        await this.extension.init();

        setTimeout(() => this.releaseEditTick(), 1000);
    }

    private async releaseEditTick() {
        // Run on tick, which is determined
        if (this.enquedEdits.length === 0) {
            setTimeout(() => this.releaseEditTick(), 1000);
            return;
        }

        // Release the oldest edit
        const edit = this.enquedEdits.shift();
        TeyoraPatrol.TP.tempOnNewFeedEdit(edit);

        // Wait for between 1 and 0.3 seconds depending on how many edits are left
        const waitTime = Math.min(1000, Math.min(300, this.enquedEdits.length * 100));
        setTimeout(() => this.releaseEditTick(), waitTime);
    }
}