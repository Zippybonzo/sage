// Handles logging admin events
import TeyoraDB from "../db/TeyoraDB";
import { i as AdminLogEvent } from "../db/dbcollections/adminlog";
import { i as User } from "../db/dbcollections/user";

export default class AdminLog {
    // Generates action IDs
    private generateID(): string {
        return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    }

    // Create a new log event
    // Special perms aren't required for log events, but they shouldn't
    // be called directly to prevent abuse and use generic terms for internationalization
    public createLogEvent(db: TeyoraDB, actor: User, target: User, isPublic: boolean, source: string, action: string, reason?: string): Promise<AdminLogEvent> {
        return new Promise((resolve, reject) => {
            db.adminLog.create({
                teyoraActionID: this.generateID(),
                username: actor.username,
                userID: actor.userID,
                action: action,
                actionSource: source,
                actionDate: new Date(),
                actionTarget: target.userID,
                actionDetails: {
                    targetUsername: target.username,
                    reason: reason ?? "No reason provided"
                },
                isPublic: isPublic
            }).then((event) => {
                resolve(event);
            }).catch((err) => {
                reject(err);
            });
        });
    }

    // Get past 30 log events - only administrators can see hidden logs
    // TODO
    // user = query user
    public getLogs(db: TeyoraDB, user: User): Promise<AdminLogEvent[]> {
        return new Promise((resolve, reject) => {
            db.adminLog.find({
                $or: [
                    { isPublic: true },
                    { isPublic: false, userID: user.userID } // GDPR: People can see all records relevent to themselves
                ]
            }).sort({ actionDate: -1 }).limit(30).then((events) => {
                resolve(events);
            }).catch((err) => {
                reject(err);
            });
        });
    }
}