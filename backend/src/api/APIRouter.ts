import { Router } from "express";
import { TY_BACKEND_JWT_SECRET, TY_BACKEND_OAUTH2_ACCESS_TOKEN } from "../../../common/src/backend/BackendSecretConstants";
import { TY_CURRENT_BASE_URL, TY_CURRENT_DOMAIN } from "../../../common/src/backend/BackendConstants";
import WMFOAuthDriver from "./WMFOAuthDriver";
import jwt from "jsonwebtoken";
import axios from "axios";
import TeyoraDB from "../db/TeyoraDB";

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
                message: "Welcome to the API!",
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

                // Make the JWT
                const jwtToken = jwt.sign({
                    hello: "This JWT was made using a Teyora instance",
                    tokenID: Math.random().toString(36).substring(2, 12), // for token blacklisting
                    authSource: "wmf",
                    user: `WMF:${profileRequest.data.username}`,
                    WMFOAuthToken: token,
                    domain: TY_CURRENT_DOMAIN,
                    dateIssued: new Date().toISOString(),
                    issuedTo: "SuperOverlord"
                }, TY_BACKEND_JWT_SECRET, {
                    expiresIn: "1h",
                });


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
            const jwtToken = req.cookies.DONOTSHARE_teyoraJWT;
            if (jwtToken == null) {
                // No JWT, no user
                res.status(401).json({
                    message: "No JWT found, please login",
                });
                return;
            }

            // not sure on the types here, but we shouldn't have issues
            jwt.verify(jwtToken, TY_BACKEND_JWT_SECRET, async (err: any, decoded: any) => {
                if (err) {
                    // JWT is invalid, no user
                    res.status(401).json({
                        message: "Token invalid: "+ err.message,
                    });
                    return;
                }

                // JWT is valid, get the user info
                let userInfo = await this.db.user.findOne({username: decoded.user});
                if (userInfo == null) {
                    // User not found, create a new user

                    // Generate a random 16 string for user ID
                    const userID = Math.random().toString(36).substring(2, 18);
                    
                    userInfo = await this.db.user.create({
                        username: decoded.user,
                        userID: userID,
                        creationDate: new Date().toISOString(),
                        creationSource: "Teyora API/WebApp",
                        userSource: decoded.authSource,
                        preferredLocale: "en",
                        lastOnline: new Date().toISOString(),
                        isAdmin: false,
                        isSuspended: true,
                        isVerified: false,
                        isApproved: false,
                        isLocked: false,
                        isOverlord: false,
                    });
                }

                // Return the user info
                res.status(200).json(userInfo);
            });
        });

    }
}