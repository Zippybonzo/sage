import { Router } from "express";
import { TY_BACKEND_OAUTH2_ACCESS_TOKEN } from "../../../common/src/backend/BackendSecretConstants";
import WMFOAuthDriver from "./WMFOAuthDriver";

// This is the main API router, it handles all API points and what they do.
export default class APIRouter {
    private readonly router: Router;
    private readonly wmfOAuth: WMFOAuthDriver;
    
    constructor() {
        this.router = Router();
        this.wmfOAuth = new WMFOAuthDriver();
        this.routes();
    }
    
    public getRouter(): Router {
        return this.router;
    }
    
    private routes() {
        // This is all our API routes :)
        this.router.get("/api", (req, res) => {
            res.json({
                message: "Welcome to the API!",
            });
        });

        // WMF OAuth redirect (doesn't work on self token)
        this.router.get("/api/oauth/wmf/redirect", (req, res) => {
            // This won't work on self tokens
            if (TY_BACKEND_OAUTH2_ACCESS_TOKEN.length > 0) {
                res.status(400).json({
                    message: "Access token is set, this endpoint is not available. You shouldn't need to authenticate as your JWT should hold this.",
                });
                return;
            }

            // URL https://meta.wikimedia.org/w/rest.php/oauth2/authorize
            res.redirect(this.wmfOAuth.getAuthURL());
        });
    }
}