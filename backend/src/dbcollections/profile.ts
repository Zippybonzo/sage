import mongoose from "mongoose";
export interface i extends mongoose.Document {
    username: string, // The username of the user, used by those who don't know UID i.e. (WMF:Ed6767)
    userID: string, // The userID of the user, used to identify the user
    profile: any // The profile of the user, e.g. their name, pronouns, bio, etc.
}

export const s = new mongoose.Schema({
    username: {
        type: String,
        required: true
    },
    userID: {
        type: String,
        required: true
    },
    profile: {
        type: Object,
        required: true
    }
});