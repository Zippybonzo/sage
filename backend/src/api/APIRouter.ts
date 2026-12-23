import { Request, Response, Router } from "express";
import WMFOAuthDriver from "./WMFOAuthDriver";
import SageDB from "../db/SageDB";
import { SAGE_BACKEND_IDENTIFIER } from "../../../common/src/Constants";
import RouteDefs from "./routes/RouteDefs";
import ExtensionHost from "../extensions/ExtensionHost";

// This is the main API router, it handles all API points and what they do.
export default class APIRouter {
    private readonly router: Router;
    static wmfOAuth: WMFOAuthDriver;
    private db: SageDB;
    
    constructor(db: SageDB, private extensions: ExtensionHost) {
        this.router = Router();
        APIRouter.wmfOAuth = new WMFOAuthDriver();
        this.db = db;
        this.routes();
    }
    
    public getRouter(): Router {
        return this.router;
    }
    
    private routes() {
        // Basic unstructured API endpoints
        this.router.get("/api", (req, res) => {
            res.json({
                message: "Welcome to the Sage API!",
                version: SAGE_BACKEND_IDENTIFIER
            });
        });

        // Which extensions should the frontend activate
        this.router.get("/api/info/extensions", (req, res) => {
            res.json(this.extensions.enabledIDs());
        });

        // Logout API
        this.router.get("/api/logout", (req, res) => {
            // Only by going there. A picture or script with this address must not log anyone out.
            const wantedAs = req.get("Sec-Fetch-Dest");
            if (wantedAs && wantedAs !== "document") {
                res.status(400).json({ error: "errors:server.internal" });
                return;
            }
            res.clearCookie("DONOTSHARE_sageJWT");
            res.redirect("/"); // Redirect to the homepage
        });

        // Everything else...
        Object.keys(RouteDefs).forEach((baseKey) => {
            Object.keys(RouteDefs[baseKey]).forEach((route) => {
                const routeDef = RouteDefs[baseKey][route];
                const routeSplit = route.split(" ");
                const method = routeSplit[0];
                const routeName = routeSplit[1];

                const handler = async (req: Request, res: Response) => {
                    try {
                        await (await routeDef).default({ db: this.db, extensions: this.extensions, req, res });
                    } catch (error) {
                        console.error(error);
                        if (!res.headersSent) res.status(500).json({ error: "errors:server.internal" });
                    }
                };

                switch (method) {
                    case "GET": this.router.get(`/api/${baseKey}/${routeName}`, handler); break;
                    case "PUT": this.router.put(`/api/${baseKey}/${routeName}`, handler); break;
                    case "POST": this.router.post(`/api/${baseKey}/${routeName}`, handler); break;
                    case "DELETE": this.router.delete(`/api/${baseKey}/${routeName}`, handler); break;
                    default:
                        console.error(`Unknown method ${method} for route ${route}`);
                        break;
                }
            });
        });
    }
}