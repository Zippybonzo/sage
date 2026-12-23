// Verifies JWTs
import { JWT_SECRET } from "../settings";
import { SAGE_DEBUG } from "../../../common/src/Constants";
import { UserEntry } from "../db/schema";
import UserAuth from "./UserAuth";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { Request, Response } from "express";
import SageDB from "../db/SageDB";
import { OAuthTokens } from "../api/WMFOAuthDriver";

if (!SAGE_DEBUG && JWT_SECRET.length < 32) throw new Error("The JWT secret (SAGE_JWT_SECRET) must be at least 32 random characters");
const TOKEN_KEY = Buffer.from(crypto.hkdfSync("sha256", JWT_SECRET, "", "sage wikimedia token", 32));

export function sealToken(token: OAuthTokens, userID: string): string {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", TOKEN_KEY, iv).setAAD(Buffer.from(userID));
    const sealed = Buffer.concat([cipher.update(JSON.stringify({ token: token.token, secret: token.secret }), "utf8"), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), sealed]).toString("base64url");
}

export function openToken(sealed: unknown, userID: string): OAuthTokens {
    if (typeof sealed !== "string") throw new Error("This login is from an older version of Sage");
    const data = Buffer.from(sealed, "base64url");
    const decipher = crypto.createDecipheriv("aes-256-gcm", TOKEN_KEY, data.subarray(0, 12), { authTagLength: 16 })
        .setAAD(Buffer.from(userID)).setAuthTag(data.subarray(12, 28));
    return JSON.parse(Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString("utf8"));
}

export class InvalidLogin extends Error {}

export interface CurrentRequestInfo {
    user: UserEntry,
    WMFOAuthToken: OAuthTokens,
}
export default class JWTVerify {

    public static pullJWT(req: Request, res: Response): string {
        const jwtToken = req.cookies.DONOTSHARE_sageJWT;
        if (!jwtToken) {
            res.status(401).json({
                message: "Your request couldn't be authenticated, please log in again.",
            });
            return "ERROR";
        }
        return jwtToken;
    }

    public static newJWT(user: UserEntry, WMFOAuthToken: OAuthTokens): Promise<string> {
        return new Promise((resolve) => {
            const jwtToken = jwt.sign({
                tokenID: Math.random().toString(36).substring(2, 12), // for token blacklisting (not used yet)
                userID: user.userID,
                username: user.username,
                WMFOAuthToken: sealToken(WMFOAuthToken, user.userID),
                dateIssued: new Date().toISOString(),
            }, JWT_SECRET, {
                expiresIn: "12h",
            });
            resolve(jwtToken);
        });
    }

    public static verify(db: SageDB, req: Request): Promise<CurrentRequestInfo> {
        return new Promise((resolve, reject) => {
            const jwtToken = req.cookies.DONOTSHARE_sageJWT;

            if (typeof jwtToken !== "string") {
                // No JWT, no user
                reject(new InvalidLogin("You're not logged in, please go back to the homepage and log in."));
                return;
            }

            // not sure on the types here, but we shouldn't have issues
            jwt.verify(jwtToken, JWT_SECRET, { algorithms: ["HS256"] }, async (err: any, decoded: any) => {
                if (err) {
                    // JWT is invalid, no user
                    reject(new InvalidLogin(err.message));
                    return;
                }

                // JWT is valid, get the user info (use NPV as this is only for this users eyes)
                let user: UserEntry;
                let WMFOAuthToken: OAuthTokens;
                try {
                    WMFOAuthToken = openToken(decoded.WMFOAuthToken, decoded.userID);
                } catch (error) {
                    reject(new InvalidLogin("The Wikimedia token cannot be read"));
                    return;
                }
                try {
                    user = await UserAuth.getUserNPV(db, decoded.userID);
                } catch (error) {
                    reject(error); // Such as a lost database connection
                    return;
                }

                if (user == null) {
                    // User doesn't exist, no user, which is weird, so handle it
                    reject(new InvalidLogin("The logged in user doesn't exist"));
                    return;
                }

                resolve({
                    user: user,
                    WMFOAuthToken,
                });
            });
        });
    }
}

