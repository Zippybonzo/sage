import mongoose from "mongoose";
export interface i extends mongoose.Document {
    teyoraWarningID: string, // The warning ID, used to identify the warning on Teyora
    warningType: string, // The type of warning, e.g. "Spam"
    warningActor: string, // The userID of the user who submitted the warning
    associatedRevisions: Array<any>, // The teyoraRevisionIDs associated with the warning
    warningInfo: any, // The information about the warning, e.g. the user who submitted the warning
    warningDate: Date, // The date the warning was submitted
    undone: boolean, // Whether the warning has been undone or not
    undoDate: Date, // The date the warning was undone
    undoInfo: any, // The information about the undo, e.g. the user who undid the warning
}

export const s = new mongoose.Schema({
    teyoraWarningID: {
        type: String,
        required: true,
        unique: true,
    },
    warningType: {
        type: String,
        required: true,
    },
    warningActor: {
        type: String,
        required: true,
    },
    associatedRevisions: {
        type: Array,
        required: true,
    },
    warningInfo: {
        type: Object,
        required: true,
    },
    warningDate: {
        type: Date,
        required: true,
    },
    undone: {
        type: Boolean,
        required: true,
    },
    undoDate: {
        type: Date,
        required: true,
    },
    undoInfo: {
        type: Object,
        required: true,
    },
});