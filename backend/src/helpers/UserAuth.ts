// Handles creating and modifying users
// Also handles checking if the user has permission to do things

import TeyoraDB from "../db/TeyoraDB";
import { i as User } from "../db/dbcollections/user";
import AdminLog from "./AdminLog";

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
    ): Promise<User> {
        return new Promise(async (resolve, reject) =>{
            // Create a new account
            let userInfo = await db.user.findOne({username: username});
            if (userInfo != null) reject(new Error("User already exists"));

            // Find the superoverlord if they exist
            const SuperOverlord = await db.user.findOne({userID: "SuperOverlord"});

            // Ceate a new user

            // Generate a random 16 string for user ID
            // If the superoverlord doesn't exist, set the user to be the superoverlord
            const userID = SuperOverlord == null ? "SuperOverlord" : Math.random().toString(36).substring(2, 18);
            
            userInfo = await db.user.create({
                username: username,
                userID: userID,
                creationDate: new Date().toISOString(),
                creationSource: creationSource,
                userSource: userSource,
                preferredLocale: preferredLocale ?? "en",
                lastOnline: new Date().toISOString(),
                isAdmin: SuperOverlord == null, // If the superoverlord doesn't exist, we need them to be an admin
                isSuspended: false,
                isVerified: SuperOverlord == null, // If the superoverlord doesn't exist, we need them to be verified
                isApproved: SuperOverlord == null, // If the superoverlord doesn't exist, we need them to be approved
                isLocked: false,
                isOverlord: SuperOverlord == null, // If the superoverlord doesn't exist, we need them to be an overlord
            });

            // Now log the creation

            await AdminLog.createLogEvent(db, userInfo, userInfo, true, "Teyora", "CreateUser", "User created");

            resolve(userInfo);
            
        });
    }

    // Get a user without checking if they can
    // Internal Use only (No Permission Verification)
    public static async getUserNPV(db: TeyoraDB, userID: string): Promise<User> {
        return await db.user.findOne({userID: userID});
    }

    // Same as above, but with a username
    public static async getUserNPVByUsername(db: TeyoraDB, username: string): Promise<User> {
        return await db.user.findOne({username: username});
    }

}