import mongoose from "mongoose";
// Database type definitions - make sure these are inline with mongoSetup.js (which should probably be updated)
// TODO: replace any types here with established structures


export interface SharedWatchlist extends mongoose.Document {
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