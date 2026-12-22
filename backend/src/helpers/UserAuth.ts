// Handles creating and modifying users
// Also handles checking if the user has permission to do things

import { eq } from "drizzle-orm";
import { Request, Response } from "express";
import SageDB from "../db/SageDB";
import { configs, ProfileEntry, profiles, UserEntry, UserProfile, users } from "../db/schema";
import AdminLog from "./AdminLog";
import JWTVerify, { CurrentRequestInfo } from "./JWTVerify";
import { WikiSupport } from "../info/wikis/WikiSupport";
import WMFOAuthDriver from "../api/WMFOAuthDriver";

// Treat this as "can run as admin/whilst suspended, etc."
// These are DELIBERATELY not optional, so every request has clear permissions
export interface UserSecurityRequirements {
    SuperOverlordOnly: boolean;
    OverlordOnly: boolean;
    AdminOnly: boolean;
    VerifiedOnly: boolean;
    ApprovedUsersOnly: boolean;
    LockedUsersCanRun: boolean; // For users who haven't been proved eligible
    SuspendedCanRun: boolean;
}

export default class UserAuth {
    // All functions take in a user object, and a DB object

    // Create a user in the database, will create a SuperOverlord if one doesn't exist
    // DO NOT ALLOW USERS TO CALL THIS, it's for internal use only
    // No permissions here, users may be upgraded later
    public static async createUser(
            db: SageDB,
            username: string,
            creationSource: string,
            userSource: string,
            preferredLocale?: string,
    ): Promise<UserEntry> {
        if (await UserAuth.getUserNPVByUsername(db, username)) throw new Error("User already exists");

        // Find the superoverlord if they exist
        const SuperOverlord = await UserAuth.getUserNPV(db, "SuperOverlord");

        // Generate a random 16 string for user ID
        // If the superoverlord doesn't exist, set the user to be the superoverlord
        const userID = SuperOverlord == null ? "SuperOverlord" : Math.random().toString(36).substring(2, 18);

        await db.client.insert(users).values({
            userID,
            username,
            userSource,
            preferredLocale,
            lastOnline: new Date(), // Account is created now
            isAdmin: SuperOverlord == null, // If no superoverlord, they are
            isSuspended: false,
            isVerified: SuperOverlord == null, // If no superoverlord, they are
            isApproved: false, // Always false, this is sorted later in first login
            isLocked: true, // Until proven eligible
            isOverlord: SuperOverlord == null,
            creationDate: new Date(),
            creationSource,
        });

        const userInfo = await UserAuth.getUserNPV(db, userID);

        // Now log the creation
        await AdminLog.createLogEvent(db, userInfo, userInfo, true, "sage", "CreateUser", "User created");

        return userInfo;
    }

    // Get a user without checking if they can
    // Internal Use only (No Permission Verification)
    public static async getUserNPV(db: SageDB, userID: string): Promise<UserEntry> {
        const [user] = await db.client.select().from(users).where(eq(users.userID, userID)).limit(1);
        return user ?? null;
    }

    // Same as above, but with a username
    public static async getUserNPVByUsername(db: SageDB, username: string): Promise<UserEntry> {
        const [user] = await db.client.select().from(users).where(eq(users.username, username)).limit(1);
        return user ?? null;
    }

    // Modify a user in the database (No permission verification) - changing user ID should be impossible
    // WARNING: This CAN result in privilege escalation. Do not call it directly unless necessary, or let the user set it.
    public static async modifyUserNPV(db: SageDB, user: UserEntry): Promise<UserEntry> {
        const { userID, ...changes } = user;
        const [result] = await db.client.update(users).set(changes).where(eq(users.userID, userID));
        if (result.affectedRows === 0) throw new Error("User not found");
        return user;
    }

    // Verifies if the user can run the request and returns a user (KEEP SECURITY IN MIND HERE)
    // This also updates if the user is online
    public static async getAndVerifyRequestInfo(
        db: SageDB,
        req: Request,
        res: Response,
        security: UserSecurityRequirements,
    ): Promise<CurrentRequestInfo | boolean> {
        // First we need to verify the JWT that should be in request cookies
        const jwtToken = JWTVerify.pullJWT(req, res);
        if (jwtToken === "ERROR") return false; // A response has already been sent
        try {
            // Now verify the JWT
            const CRI: CurrentRequestInfo = await JWTVerify.verify(db, req);

            const user = CRI.user;
            
            // Check if the user was last online more than two minutes ago
            // This is so we don't have to do this every time a user is online
            if (user.lastOnline.getTime() < (new Date()).getTime() - 120000) {
                // Update the user's last online time
                user.lastOnline = new Date();
                await UserAuth.modifyUserNPV(db, user);
            }

            // Verify if the user can run the request

            // If the user is suspended, reject
            if (user.isSuspended && !security.SuspendedCanRun) return false;

            // If the user is locked, reject
            if (user.isLocked && !security.LockedUsersCanRun) return false;

            // Let SuperOverlord run everything from here
            if (user.userID === "SuperOverlord") return CRI;

            // If the request is SuperOverlord only, reject as the SuperOverlord has all permissions
            if (security.SuperOverlordOnly) return false;

            // If the request is Overlord only, reject if the user isn't an overlord
            if (security.OverlordOnly && !user.isOverlord) return false;

            // If the request is Admin only, reject if the user isn't an admin or overlord
            if (security.AdminOnly && (!user.isAdmin && !user.isOverlord)) return false;

            // If the request is Verified only, reject if the user isn't verified
            if (security.VerifiedOnly && (!user.isVerified && !user.isAdmin && !user.isOverlord)) return false;

            // If the request is Approved only, reject if the user isn't approved
            if (security.ApprovedUsersOnly && (!user.isApproved && !user.isAdmin && !user.isOverlord)) return false;

            // No other limitations, return the info
            return CRI;
        } catch (error) {
            throw error; // pass this down, the authedroute is wrapped so it won't run
        }
    }

    // Unlock/auto-approve a user
    // WARNING: Privilege escalation possible - DO NOT set anything except isLocked/IsApproved
    public static async unlockUser(db: SageDB, WMFOAuth: WMFOAuthDriver, CRI: CurrentRequestInfo,  WikiDB: string): Promise<UserEntry> {
        const user = CRI.user;
        if (!user.isLocked && user.isApproved) return user; // There's nothing to do

        // Get wiki info
        const WikiInfo = WikiSupport[WikiDB];
        if (WikiInfo == null) throw new Error("Invalid wiki");

        // Get user rights from the wiki
        const authxios = WMFOAuth.getAuthedAxios(CRI.WMFOAuthToken);

        let profileRequest;
        try {
            profileRequest = (await authxios.get(`${WikiInfo.url}/w/api.php?action=query&meta=userinfo&uiprop=rights&format=json`)).data;
        } catch (error) {
            throw new Error("Failed to get user info from wiki");
        } 
        if (profileRequest.query == null ||
            profileRequest.query.userinfo == null ||
            profileRequest.query.userinfo.rights == null) throw new Error("Invalid response from wiki");

        const editorRights: string[] = profileRequest.query.userinfo.rights;
        
        // Users can be unlocked if they are auto approved
        if (user.isLocked && editorRights.includes("autoconfirmed")) {
            // Unlock the user
            user.isLocked = false;

            // Log the unlock
            await AdminLog.createLogEvent(db, user, user, true, "sage", "UnlockUser", "User unlocked with " + WikiDB);
        }

        // Auto approval, if user isn't approved and rights include "rollback"
        if (!user.isApproved && editorRights.includes("rollback")) {
            // Approve the user
            user.isApproved = true;

            // Log the approval
            await AdminLog.createLogEvent(db, user, user, true, "sage", "ApproveUser", "User approved with " + WikiDB);
        }

        // Update the user with new details
        const newUser = await UserAuth.modifyUserNPV(db, user);

        return newUser;
    }

    // Get the user's profile (No permission verification)
    public static async getUserProfileNPV(db: SageDB, user: UserEntry): Promise<ProfileEntry> {
        const [profile] = await db.client.select().from(profiles).where(eq(profiles.userID, user.userID)).limit(1);
        return profile ?? {} as ProfileEntry; // No profile
    }

    // Set the user's profile (No permission verification)
    public static async setUserProfileNPV(db: SageDB, user: UserEntry, profile: UserProfile): Promise<UserProfile> {
        const changes = { username: user.username, profile };
        await db.client.insert(profiles)
            .values({ userID: user.userID, ...changes })
            .onDuplicateKeyUpdate({ set: changes });
        return profile;
    }

    // Get the user's preferences (config) (No permission verification)
    public static async getUserPreferencesNPV(db: SageDB, user: UserEntry): Promise<{[key: string]: any}> {
        const [row] = await db.client.select().from(configs).where(eq(configs.userID, user.userID)).limit(1);
        // No preferences - we don't need to create them as this is done when set
        return row?.config ?? {};
    }

    // Set the user's preferences (config) (No permission verification)
    public static async setUserPreferencesNPV(db: SageDB, user: UserEntry, preferences: {[key: string]: any}): Promise<{[key: string] : any}> {
        const previousConfig = await UserAuth.getUserPreferencesNPV(db, user);
        const changes = { config: preferences || {}, previousConfig, lastModified: new Date() };
        await db.client.insert(configs)
            .values({ userID: user.userID, ...changes })
            .onDuplicateKeyUpdate({ set: changes });

        return preferences; // Return the actual preferences, this is what's useful
    }

}
