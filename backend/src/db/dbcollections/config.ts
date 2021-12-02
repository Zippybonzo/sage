import mongoose from "mongoose";
export interface i extends mongoose.Document {
    userID: string, // The userID of the user, used to identify the user here as configs are not public
    config: any, // The config object
    lastModified: Date, // The last time the config was modified
    previousConfig: any, // The previous config object (for undoing)
}

export const s = new mongoose.Schema({
    userID: {
        type: String,
        required: true,
    },
    config: {
        type: Object,
        required: true,
    },
    lastModified: {
        type: Date,
        required: true,
    },
    previousConfig: {
        type: Object,
        required: false,
    },
});