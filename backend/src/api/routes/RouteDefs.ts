// Contains all routes for the api
// /api/{key}/{value}
// Put your protocol at the start of the url, for example GET wmf/redirect
import { Response, Request } from "express";
import TeyoraDB from "../../db/TeyoraDB";

// Routes

export interface RouteParams {
    res: Response,
    req: Request,
    db: TeyoraDB
}

const RouteDefs:Record <string, Record <string, Promise<any>>> = { // todo: fix the "any" here
    "info": {
        "GET wikisupport": (import("./info/wikisupport")),
    },

    "oauth" : {
        "GET wmf/redirect": (import("./oauth/wmfloginredirect")),
        "GET wmf/callback": (import("./oauth/wmflogincallback")),
    },

    "user": {
        "GET preferences": (import("./user/getpreferences")),
        "PUT preferences": (import("./user/putpreferences")),
        "GET profile": (import("./user/getprofile")),
        "PUT profile": (import("./user/putprofile")),
        "GET info": (import("./user/info")),
        "GET unlock": (import("./user/unlock")),
    },

    "workspace": {
        "PUT create": (import("./workspace/create")),
        "GET joined": (import("./workspace/joined")),
        "GET get": (import("./workspace/get")),
        "PUT supasearch": (import("./workspace/supasearch")),
    },
};

export default RouteDefs;