import mongoose from "mongoose";
export interface i extends mongoose.Document {
    teyoraSharedWatchlistID: string, // The shared watchlist ID, used to identify the shared watchlist on Teyora
    sharedWatchlistOwner: string, // The userID of the user who owns the shared watchlist
    sharedWatchlistName: string, // The name of the shared watchlist
    sharedWatchlistDescription: string, // The description of the shared watchlist
    sharedWatchlistParticipants: Array<any>, // The user ID participants of the shared watchlist
    sharedWatchlistIcon: string, // The icon of the shared watchlist
    sharedWatchlistConfig: any, // The config of the shared watchlist
    sharedWatchlistCreationDate: Date, // The date the shared watchlist was created
    sharedWatchlistLastModified: Date, // The date the shared watchlist was last modified
    sharedWatchlistLastActive: Date, // The date the shared watchlist was last active
    sharedWatchlistIsLocked: boolean, // Whether the shared watchlist is locked or not
    sharedWatchlistIsPublic: boolean, // Whether the shared watchlist is public or not
    sharedWatchlistIsDeleted: boolean, // Whether the shared watchlist is deleted or not
    sharedWatchlistIsJoinable: boolean, // Whether the shared watchlist is joinable or invite only
}

export const s = new mongoose.Schema({
    teyoraSharedWatchlistID: {
        type: String,
        required: true,
        unique: true,
    },
    sharedWatchlistOwner: {
        type: String,
        required: true,
    },
    sharedWatchlistName: {
        type: String,
        required: true,
    },
    sharedWatchlistDescription: {
        type: String,
        required: true,
    },
    sharedWatchlistParticipants: {
        type: Array,
        required: true,
    },
    sharedWatchlistIcon: {
        type: String,
        required: true,
    },
    sharedWatchlistConfig: {
        type: Object,
        required: true,
    },
    sharedWatchlistCreationDate: {
        type: Date,
        required: true,
    },
    sharedWatchlistLastModified: {
        type: Date,
        required: true,
    },
    sharedWatchlistLastActive: {
        type: Date,
        required: true,
    },
    sharedWatchlistIsLocked: {
        type: Boolean,
        required: true,
    },
    sharedWatchlistIsPublic: {
        type: Boolean,
        required: true,
    },
    sharedWatchlistIsDeleted: {
        type: Boolean,
        required: true,
    },
    sharedWatchlistIsJoinable: {
        type: Boolean,
        required: true,
    },
});