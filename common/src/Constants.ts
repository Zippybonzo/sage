/*
sage project constants - change behaviour for your instance here.
*/

import {SAGE_GIT_HASH} from "./DynamicConstants";

export const SAGE_DEBUG = process.env.NODE_ENV === "production" ? "production" : "development";

// Version management
export const SAGE_FRONTEND_VERSION = "INDEV 0.0.1";
export const SAGE_BACKEND_VERSION = "0.1.0";

// Version identifiers
export const SAGE_FRONTEND_IDENTIFIER = `${SAGE_FRONTEND_VERSION}${
    SAGE_DEBUG ? "d" : "p"
}-${SAGE_GIT_HASH.substr(0, 6)}`;
export const SAGE_BACKEND_IDENTIFIER = `${SAGE_BACKEND_VERSION}${
    SAGE_DEBUG ? "d" : "p"
}-${SAGE_GIT_HASH.substr(0, 6)}`;

/** Backend constants **/

/** Frontend constants **/

// How long to forcefully delay the rendering of the Sage app for - this is utilised to add the "sage" splash screen when loading is fast.
// This serves no useful purpose outside of being aesthetically pleasing. If loading takes longer, lower this time.
export const SAGE_FRONTEND_SPLASH_DELAY = 0;

// How long to wait between each dialog in a queue
export const SAGE_FRONTEND_DIALOG_DELAY = 300;

// How long the verification loader should take
export const SAGE_FRONTEND_VERIFICATION_LOADER_DELAY = 2000;

// If you have a Sentry or GlitchTip instance, put the DSN here
// If you are setting up your own instance, PLEASE remove the default DSN.
export const SAGE_SENTRY_DSN = "https://941665b8251c414aba83773966b5b49f@tyanalytics.wmcloud.org/1";