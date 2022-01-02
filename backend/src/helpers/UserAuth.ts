// Handles creating and modifying users
// Also handles checking if the user has permission to do things

import TeyoraDB from "../db/TeyoraDB";
import { UserEntry } from "../db/dbcollections/user";
import AdminLog from "./AdminLog";
import { MangoResponse } from "nano";

export default class UserAuth {
    // All functions take in a user object, and a DB object

    // Create a user in the database, will create a SuperOverlord if one doesn't exist
    // DO NOT ALLOW USERS TO CALL THIS, it's for internal use only
    // No permissions here, users may be upgraded later
    public static createUser(
            db: TeyoraDB,
            username: string,
            creationSource: string,
            userSource: string,
            preferredLocale?: string,
    ): Promise<UserEntry> {
        return new Promise(async (resolve, reject) =>{
            // Create a new account
            let userInfo = await UserAuth.getUserNPVByUsername(db, username);
            if (userInfo != null) reject(new Error("User already exists"));

            // Find the superoverlord if they exist
            const SuperOverlord = await UserAuth.getUserNPV(db, "SuperOverlord");

            // Ceate a new user

            // Generate a random 16 string for user ID
            // If the superoverlord doesn't exist, set the user to be the superoverlord
            const userID = SuperOverlord == null ? "SuperOverlord" : Math.random().toString(36).substring(2, 18);
            
            await db.User.insert(new UserEntry(
                username, // Username
                userID, // User ID
                userSource, // User Source
                preferredLocale, // Preferred Locale
                new Date(), // Last Online now, account is created
                SuperOverlord == null, // Is Admin (if no superoverlord, they are)
                false, // Is Suspended
                SuperOverlord == null, // Is Verified (if no superoverlord, they are)
                false, // Is Approved, always false, this is sorted later in first login
                false, // Is Locked
                SuperOverlord == null, // Is Overlord
                new Date(),
                creationSource
            ));

            // Set userinfo to the new user
            userInfo = await UserAuth.getUserNPV(db, userID);

            // Now log the creation

            await AdminLog.createLogEvent(db, userInfo, userInfo, true, "Teyora", "CreateUser", "User created");

            resolve(userInfo);
            
        });
    }

    // Get a user without checking if they can
    // Internal Use only (No Permission Verification)
    public static async getUserNPV(db: TeyoraDB, userID: string): Promise<UserEntry> {
        const UserQuery: MangoResponse<UserEntry> = await db.User.find({
            "selector": {
                "userID": userID
            }
        });

        if (UserQuery.docs.length == 0) return null;
        return UserQuery.docs[0];
    }

    // Same as above, but with a username
    public static async getUserNPVByUsername(db: TeyoraDB, username: string): Promise<UserEntry> {
        const UserQuery: MangoResponse<UserEntry> = await db.User.find({
            "selector": {
                "username": username
            }
        });

        if (UserQuery.docs.length == 0) return null;
        return UserQuery.docs[0];
    }

}