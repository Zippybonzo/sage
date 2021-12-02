// Connects and interfaces with MongoDB
// This is very much raw and shouldn't handle any logic, security, etc.

import mongoose from "mongoose";
import { TY_BACKEND_MONGO_PASSWORD, TY_BACKEND_MONGO_USERNAME } from "../../../common/src/backend/BackendSecretConstants";

// Import all dbcollections here
import {i as AdminLog, s as AdminLogSchema} from "./dbcollections/adminlog";
import {i as Config, s as ConfigSchema} from "./dbcollections/config";
import {i as Discussion, s as DiscussionSchema} from "./dbcollections/discussion";
import {i as Profile, s as ProfileSchema} from "./dbcollections/profile";
import {i as Revision, s as RevisionSchema} from "./dbcollections/revision";
import {i as SharedWatchlist, s as SharedWatchlistSchema} from "./dbcollections/sharedwatchlist";
import {i as User, s as UserSchema} from "./dbcollections/user";
import {i as WarningLog, s as WarningLogSchema} from "./dbcollections/warninglog";
import {i as Workspace, s as WorkspaceSchema} from "./dbcollections/workspace";

export default class TeyoraDB {
    // db is private, we expose each collection not the db itself
    private db: mongoose.Connection;

    // Each individual collection here
    public adminLog: mongoose.Model<AdminLog>;
    public config: mongoose.Model<Config>;
    public discussion: mongoose.Model<Discussion>;
    public profile: mongoose.Model<Profile>;
    public revision: mongoose.Model<Revision>;
    public sharedWatchlist: mongoose.Model<SharedWatchlist>;
    public user: mongoose.Model<User>;
    public warningLog: mongoose.Model<WarningLog>;
    public workspace: mongoose.Model<Workspace>;


    // Connection function
    public async connect(): Promise<void> {
        // Connect to the database and establish schemas etc.
        const adminDB = await mongoose.connect(`mongodb://${TY_BACKEND_MONGO_USERNAME}:${TY_BACKEND_MONGO_PASSWORD}@localhost:27017/admin`);
        // Change to the Teyora database
        this.db = adminDB.connection.useDb("teyora");

        // Now assign each collection a model
        this.adminLog = this.db.model("AdminLog", AdminLogSchema);
        this.config = this.db.model("Config", ConfigSchema);
        this.discussion = this.db.model("Discussion", DiscussionSchema);
        this.profile = this.db.model("Profile", ProfileSchema);
        this.revision = this.db.model("Revision", RevisionSchema);
        this.sharedWatchlist = this.db.model("SharedWatchlist", SharedWatchlistSchema);
        this.user = this.db.model("User", UserSchema);
        this.warningLog = this.db.model("WarningLog", WarningLogSchema);
        this.workspace = this.db.model("Workspace", WorkspaceSchema);
    }
}