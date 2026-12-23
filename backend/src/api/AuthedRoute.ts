// Provides an authenticated route for requests

import SageDB from "../db/SageDB";
import UserAuth, { UserSecurityRequirements } from "../helpers/UserAuth";
import { Request, Response } from "express";
import { CurrentRequestInfo, InvalidLogin } from "../helpers/JWTVerify";

// Used to create a route that requires authentication
export interface AuthedRouteEntry {
    db: SageDB,
    security: UserSecurityRequirements,
    // eslint-disable-next-line no-unused-vars
    okayRoute: (reqInfo: AuthedRouteExit) => Promise<void>,
}

// Used on exit
export interface AuthedRouteExit {
    db: SageDB,
    res: Response,
    req: Request,
    CRI: CurrentRequestInfo,
}

export default class AuthedRoute {
    private route: AuthedRouteEntry;
    constructor(route: AuthedRouteEntry) {
        this.route = route;
    }

    public async run(req: Request, res: Response) {
        const { db, security, okayRoute } = this.route;
        try {
            const canRun = await UserAuth.getAndVerifyRequestInfo(db, req, res, security);
            if (typeof canRun == "boolean") throw new Error("unauth (typeof canRun is bool)"); // Unauthorized

            try {
                // Send the request through
                await okayRoute({
                    db,
                    res,
                    req,
                    CRI: canRun,
                });
            } catch (error) {
                // An issue occured
                console.error(error);
                if (!res.headersSent) res.status(500).json({ error: "errors:server.internal" });
            }
            
        } catch (error) {
            if (res.headersSent) return;
            if (error instanceof InvalidLogin) {
                res.clearCookie("DONOTSHARE_sageJWT");
                res.status(401).json({ error: "errors:server.pleaseLogAgain" });
                return;
            }
            res.status(403).json({
                error: "errors:server.doNotPermissionDo",
            });
        }
    }
}