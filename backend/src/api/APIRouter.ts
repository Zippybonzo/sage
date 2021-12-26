import { Router } from "express";
import { TY_BACKEND_OAUTH2_ACCESS_TOKEN } from "../../../common/src/backend/BackendSecretConstants";
import { TY_CURRENT_BASE_URL } from "../../../common/src/backend/BackendConstants";
import WMFOAuthDriver from "./WMFOAuthDriver";
import axios from "axios";
import TeyoraDB from "../db/TeyoraDB";
import UserAuth from "../helpers/UserAuth";
import JWTVerify, { CurrentRequestInfo } from "../helpers/JWTVerify";
import { TY_BACKEND_IDENTIFIER } from "../../../common/src/Constants";

// This is the main API router, it handles all API points and what they do.
export default class APIRouter {
    private readonly router: Router;
    private readonly wmfOAuth: WMFOAuthDriver;
    private db: TeyoraDB;
    
    constructor(db: TeyoraDB) {
        this.router = Router();
        this.wmfOAuth = new WMFOAuthDriver();
        this.db = db;
        this.routes();
    }
    
    public getRouter(): Router {
        return this.router;
    }
    
    private routes() {
        // This is all our API routes :)
        this.router.get("/api", (req, res) => {
            res.json({
                message: "Welcome to the Teyora API!",
                version: TY_BACKEND_IDENTIFIER
            });
        });

        // Logout API
        this.router.get("/api/logout", (req, res) => {
            // TODO: Establish auth first
            res.clearCookie("DONOTSHARE_teyoraJWT");
            res.redirect(`${TY_CURRENT_BASE_URL}`);
        });

        // WMF OAuth redirect (doesn't work on self token)
        this.router.get("/api/oauth/wmf/redirect", (req, res) => {
            // This won't work on self tokens, so we head straight to the OAuth callback
            // which will handle what to expect with a self token.
            if (TY_BACKEND_OAUTH2_ACCESS_TOKEN.length > 0) {
                res.redirect(`${TY_CURRENT_BASE_URL}/api/oauth/wmf/auth`);
                return;
            }

            // URL https://meta.wikimedia.org/w/rest.php/oauth2/authorize
            res.redirect(this.wmfOAuth.getAuthURL());
        });

        // WMF OAuth callback, this includes making a new account etc.
        this.router.get("/api/oauth/wmf/auth", async (req, res) => {
            
            if (TY_BACKEND_OAUTH2_ACCESS_TOKEN.length > 0) {
                // For self use tokens

                const token = TY_BACKEND_OAUTH2_ACCESS_TOKEN;

                // Get user info from the token, like users

                // Get metawiki profile
                const profileRequest = (await axios.get("https://meta.wikimedia.org/w/rest.php/oauth2/resource/profile", {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }));

                // Basic error handling

                if (profileRequest.status !== 200) {
                    res.status(500).json({
                        message: "Failed to get user info from WMF OAuth, check your keys in BackendSecretConstants.ts - if you don't know what this page means, copy the error message and send it to the developers.",
                        responseData: profileRequest.data,
                    });
                    return;
                }

                // Get the user info
                let userInfo = await UserAuth.getUserNPVByUsername(this.db,`WMF:${profileRequest.data.username}`);

                // If the user doesn't exist, create it
                if (!userInfo) {
                    userInfo = await UserAuth.createUser(this.db, `WMF:${profileRequest.data.username}`, "Teyora WMF Callback API", "WMF");
                }
                
                // Make the JWT
                const jwtToken = await JWTVerify.newJWT(this.db, userInfo, token);

                // Set a new HttpOnly cookie
                res.cookie("DONOTSHARE_teyoraJWT", jwtToken, {
                    httpOnly: true, // We don't set a domain as by default it's the current domain
                });
                
                // Head to the frontend
                res.redirect(`${TY_CURRENT_BASE_URL}`);
                
                return;
            }

            // TODO: From OAuth2 returned data rather than fixed token
            res.status(500).json({
                message: "Not implemented yet",
            });
        });

        // Get the user info for the current user
        this.router.get("/api/user/info", async (req, res) => {
            // First we need to verify the JWT that should be in request cookies
            const jwtToken = JWTVerify.pullJWT(req, res);
            if (jwtToken === "ERROR") return; // A response has already been sent

            try {
                // Now verify the JWT
                const CurrentRequestInfo: CurrentRequestInfo = await JWTVerify.verify(this.db, req);

                // Return the user info from the current request
                res.status(200).json(CurrentRequestInfo.user);
            } catch (error) {
                res.status(401).json({
                    message: "Failed to verify JWT",
                    error: error.message,
                });
            }
        });

    }
}