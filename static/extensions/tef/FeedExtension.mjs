/**
 * Sage Extension Framework
 * (c) 2020-2022 Sage, Ed6767, RedWarn Team
 * 
 * Defines the framework of a Feed Extension
 * This should be extended by another class
 */

export default class FeedExtension {
    Sage = null;
    SageUI = null;
    SagePatrol = null;
    MUI = null;
    ExtensionFail = null;
    NewFeedEdit = null;
    ActiveWikis = null;

    constructor(imports) {
        this.Sage = imports.Sage.SG;
        this.SageUI = imports.SageUI;
        this.SagePatrol = imports.SagePatrol.TP;
        this.MUI = imports.MUI;
        this.ActiveWikis = imports.ActiveWikis;
    }

}