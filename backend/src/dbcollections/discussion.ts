import mongoose from "mongoose";
export interface i extends mongoose.Document {
    teyoraDiscussionID: string, // The discussion ID, used to identify the discussion on Teyora
    discussionPrivacy: number, // The privacy of the discussion, e.g. 0 = public, 1 = participants only, 2 = hidden except for admins
    discussionOwner: string, // The userID of the user who created the discussion
    discussionCategory: string, // The category of the discussion, e.g. "General"
    discussionTitle: string, // The title of the discussion
    discussionParticipants: Array<any>, // The user ID participants of the discussion
    discussionMessages: Array<any>, // The messages in the discussion, including who sent the message,
                                // the message, and the date, and who's seen it
    lastActive: Date, // The last time the discussion was active
    isLocked: boolean, // Whether the discussion is locked or not
}

export const s = new mongoose.Schema({
    teyoraDiscussionID: {
        type: String,
        required: true,
        unique: true,
    },
    discussionPrivacy: {
        type: Number,
        required: true,
    },
    discussionOwner: {
        type: String,
        required: true,
    },
    discussionCategory: {
        type: String,
        required: true,
    },
    discussionTitle: {
        type: String,
        required: true,
    },
    discussionParticipants: {
        type: Array,
        required: true,
    },
    discussionMessages: {
        type: Array,
        required: true,
    },
    lastActive: {
        type: Date,
        required: true,
    },
    isLocked: {
        type: Boolean,
        required: true,
    },
});