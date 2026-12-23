// Contains all routes for the api
// /api/{key}/{value}
// Put your protocol at the start of the url, for example GET wmf/redirect
import { Response, Request } from "express";
import SageDB from "../../db/SageDB";
import ExtensionHost from "../../extensions/ExtensionHost";

// Routes

export interface RouteParams {
    res: Response,
    req: Request,
    db: SageDB,
    extensions: ExtensionHost
}

const RouteDefs:Record <string, Record <string, Promise<any>>> = { // todo: fix the "any" here
    "info": {
        // Pulls the definitions of support for all supported wikis
        "GET wikisupport": (import("./info/wikisupport")),
    },

    "oauth" : {
        // OAuth - Redirect to the WMF OAuth page
        "GET wmf/redirect": (import("./oauth/wmfloginredirect")),
        // OAuth - Callback from WMF OAuth page
        "GET wmf/callback": (import("./oauth/wmflogincallback")),
    },

    "user": {
        // Get the user's preferences
        "GET preferences": (import("./user/getpreferences")),
        // Set the user's preferences
        "PUT preferences": (import("./user/putpreferences")),
        // Get the user's profile
        "GET profile": (import("./user/getprofile")),
        // Set the user's profile
        "PUT profile": (import("./user/putprofile")),
        // Get the user's user data
        "GET info": (import("./user/info")),
        // Unlock or activate a user's account
        "GET unlock": (import("./user/unlock")),
    },

};

export default RouteDefs;
