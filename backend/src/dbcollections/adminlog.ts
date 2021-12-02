import mongoose from "mongoose";
export interface i extends mongoose.Document {
    teyoraActionID: string, // The ID of the action, used to identify the action
    username: string, // The username of the admin
    userID: string, // The userID of the admin who completed the action
    action: string, // The action that was completed
    actionSource: string, // The source of the action, e.g. Teyora Website or manually added
    actionDate: Date, // The date the action was completed
    actionTarget: string, // The target of the action, e.g. the username of the user who was affected
    actionDetails: any, // The details of the action, e.g. the user that was added/removed and why
    isPublic: boolean // Whether the action is public or not, only admins can change this
}

export const s = new mongoose.Schema({
    teyoraActionID: {
        type: String,
        required: true,
        unique: true
    },
    username: {
        type: String,
        required: true
    },
    userID: {
        type: String,
        required: true
    },
    action: {
        type: String,
        required: true
    },
    actionSource: {
        type: String,
        required: true
    },
    actionDate: {
        type: Date,
        required: true
    },
    actionTarget: {
        type: String,
        required: true
    },
    actionDetails: {
        type: Object,
        required: true
    },
    isPublic: {
        type: Boolean,
        required: true
    }
});