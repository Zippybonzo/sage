import mongoose from "mongoose";
export interface i extends mongoose.Document {
    username: string, // The username of the user, used by those who don't know UID i.e. (WMF:Ed6767)
    userID: string, // A random userID, used to identify the user, for configs etc.
    userSource: string, // The source of the user, e.g. WMF, Fandom, etc.
    // Don't put any profile or config info here, as it is stored in the profile/config model
    preferredLocale: string, // For translations: the preferred locale of the user, e.g. "en-US"
    lastOnline: Date, // The last time the server knew the user was online
    isAdmin: boolean, // Whether the user is an admin - this grants super access so be careful!
    isSuspended: boolean, // Whether the user is suspended - this lets them log in but not edit
    isVerified: boolean, // Whether the user is verified as a real person
    isApproved: boolean, // Whether the user has full access following approval, this may be automatically set
    isLocked: boolean, // Whether the user is locked - this prevents them from logging in
    isOverlord: boolean, // Whether the user is an overlord - this grants super access to all users and to add/remove admins
    isLoggedIn: boolean, // Whether the user is logged in - this is used to prevent multiple logins
    creationDate: Date, // The date the user was created
    creationSource: string, // The source of the user's creation, e.g. Teyora Website or manually added
}

export const s = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    userID: { type: String, required: true, unique: true },
    userSource: { type: String, required: true },
    preferredLocale: { type: String, required: true },
    lastOnline: { type: Date, required: true },
    isAdmin: { type: Boolean, required: true },
    isSuspended: { type: Boolean, required: true },
    isVerified: { type: Boolean, required: true },
    isApproved: { type: Boolean, required: true },
    isLocked: { type: Boolean, required: true },
    isOverlord: { type: Boolean, required: true },
    isLoggedIn: { type: Boolean, required: true },
    creationDate: { type: Date, required: true },
    creationSource: { type: String, required: true },
});