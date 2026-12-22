// Handles logging admin events
import SageDB from "../db/SageDB";
import { adminLog, UserEntry } from "../db/schema";

export default class AdminLog {

    // Create a new log event
    // Special perms aren't required for log events, but they shouldn't
    // be called directly to prevent abuse and use generic terms for internationalization
    public static async createLogEvent(db: SageDB, actor: UserEntry, target: UserEntry, isPublic: boolean, source: string, action: string, reason?: string): Promise<string> {
        const newID = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
        await db.client.insert(adminLog).values({
            sageActionID: newID,
            username: actor.username,
            userID: actor.userID,
            action,
            actionSource: source,
            actionDate: new Date(),
            actionTarget: target.username,
            actionDetails: reason,
            isPublic,
        });
        return newID;
    }

}
