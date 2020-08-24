/*
RedWarn project constants - change behaviour for your instance here.
*/

export const RW_DEBUG = process.env.NODE_ENV === "production" ? "production" : "development";

export const RW_GIT_HASH = "7d172d832b1b3328487199913d11b99dc9578f03";

// Version management
export const RW_FRONTEND_VERSION = "0.1.0";
export const RW_BACKEND_VERSION = "0.1.0";

// Version identifieers
export const RW_FRONTEND_IDENTIFIER = `${RW_FRONTEND_VERSION}${
    RW_DEBUG ? "d" : "p"
}-${RW_GIT_HASH.substr(0, 6)}`;
export const RW_BACKEND_IDENTIFIER = `${RW_BACKEND_VERSION}${
    RW_DEBUG ? "d" : "p"
}-${RW_GIT_HASH.substr(0, 6)}`;

// Frontend UI controls

// How long to forcefully delay the rendering of the RedWarn app for - this is utilised to add the "RedWarn" splash screen when loading is fast.
// This serves no useful purpose outside of being aesthetically pleasing. If loading takes longer, lower this time.
export const RW_FRONTEND_SPLASH_DELAY = 1000; 

// The wiki we are currently on. DO NOT KEEP! This must be changed later on!
export const RW_FRONTEND_WIKI = "enwiki";