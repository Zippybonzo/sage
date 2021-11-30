// Sets up mongoDB for this Teyora project

console.log(`NOTE: Run this script ONLY once on an empty mongoDB to set up the Teyora database.
This will create the database and collections, and some basic data.
If you have already set up the database, then this script will probably fail.`);

// Get mongoose
const mongoose = require('mongoose');
const prompt = require('prompt-sync')();

main().catch(err => console.log(err));

async function main() {
    // Connect to the Teyora database, if this fails then instruct the user to run the mongoDB server
    try {
        // First, get all required information from the user

        // Prompt the user to enter the admin username
        const adminUsername = await prompt(`
Welcome to Teyora!
You are in the process of setting up the database.
We're creating an "overlord" user on this instance. This will allow you to both have full owner access
to this Teyora instance.

You will need to log in using OAuth, as you usually would on Teyora, so please enter the username of this overlord,
following Teyora's internal username format. For example, a user with the username "Ed6767" who joined the instance
with Wikimedia would be "WMF:Ed6767", or a user who joined the instance with Fandom would be "Fandom:Ed6767".

This account will be given the account ID "SuperOverlord" which indicates that this account is the
owner of the entire Teyora instance and is the highest level of access.

WARNING: The overlords are the only users who can add/remove other users as admins, therefore, the role
is extremely powerful. You can edit permissions later on, but you can't remove the overlords without directly
modifying your mongoDB database.

This is not related to your database security, which we will set up later.

Enter a username (e.g. "WMF:Ed6767"): `);
        console.log("The admin user: " + adminUsername);


        await mongoose.connect('mongodb://localhost:27017/teyora');
        console.log('Connected to mongoDB');
        console.log("Creating collections...");
        // Now that we are connected, create the user collection - this will also create the DB
        const User = mongoose.model('User', {
            username: String, // The username of the user, used by those who don't know UID i.e. (WMF:Ed6767)
            userID: String, // A random userID, used to identify the user, for configs etc.
            userSource: String, // The source of the user, e.g. WMF, Fandom, etc.
            // Don't put any profile or config info here, as it is stored in the profile/config collection
            preferredLocale: String, // For translations: the preferred locale of the user, e.g. "en-US"
            lastOnline: Date, // The last time the server knew the user was online
            isAdmin: Boolean, // Whether the user is an admin - this grants super access so be careful!
            isSuspended: Boolean, // Whether the user is suspended - this lets them log in but not edit
            isVerified: Boolean, // Whether the user is verified as a real person
            isApproved: Boolean, // Whether the user has full access following approval, this may be automatically set
            isLocked: Boolean, // Whether the user is locked - this prevents them from logging in
            isOverlord: Boolean, // Whether the user is an overlord - this grants super access to all users and to add/remove admins
            isLoggedIn: Boolean, // Whether the user is logged in - this is used to prevent multiple logins
            creationDate: Date, // The date the user was created
            creationSource: String, // The source of the user's creation, e.g. Teyora Website or manually added
        });
        console.log("Established User collection");
        console.log(`Creating overlord user "${adminUsername}"`);
        // Create the overlord user
        const newUser = new User({
            username: adminUsername,
            userID: "SuperOverlord", // Indicates that this user was created during setup
            userSource: adminUsername.split(':')[0], // The source of the user, e.g. WMF, Fandom, etc. pulled from username
            lastOnline: new Date(),
            isAdmin: true,
            isSuspended: false,
            isVerified: true,
            isApproved: true,
            isLocked: false,
            isOverlord: true,
            isLoggedIn: false,
            creationDate: new Date(),
            creationSource: "Created with the Teyora setup script",
        });
        await newUser.save();
        console.log(newUser);
        console.log("Created overlord user - you will need to log in later and create a profile.");

        // Create the profile collection
        const Profile = mongoose.model('Profile', {
            username: String, // The username of the user, used by those who don't know UID i.e. (WMF:Ed6767)
            userID: String, // The userID of the user, used to identify the user
            profile: Object // The profile of the user, e.g. their name, pronouns, bio, etc.
        });

        console.log("Established Profile collection");

        // Create the config collection
        const Config = mongoose.model('Config', {
            userID: String, // The userID of the user, used to identify the user here as configs are not public
            config: Object, // The config object
            lastModified: Date, // The last time the config was modified
            previousConfig: Object, // The previous config object (for undoing)
        });

        console.log("Established Config collection");

        // Create the admin log collection
        const AdminLog = mongoose.model('AdminLog', {
            username: String, // The username of the admin
            userID: String, // The userID of the admin who completed the action
            action: String, // The action that was completed
            actionSource: String, // The source of the action, e.g. Teyora Website or manually added
            actionDate: Date, // The date the action was completed
            actionTarget: String, // The target of the action, e.g. the username of the user who was affected
            actionDetails: Object, // The details of the action, e.g. the user that was added/removed and why
            isPublic: Boolean // Whether the action is public or not, only admins can change this
        });

        console.log("Established AdminLog collection");

        // Create the revisions collection which stores revisions and the actions taken and by who, and who may be reviewing
        // a revision.

        const Revision = mongoose.model('Revision', {
            teyoraRevisionID: String, // The revision ID, used to identify the revision on Teyora
            informationPublic: Boolean, // Whether the revision is public or not, only admins can change this, may be automatically set
            wikiID: String, // The wikiID of the revision, e.g. enwiki
            revisionID: String, // The revision ID, used to identify the revision on this wiki
            reviewedBy: Array, // The users who have reviewed the revision (also mirrored in review status)
            reviewStatus: Number, // The status of the revision on Teyora,
                                    //e.g. 0 = not reviewed, 1 = approved, 2 = reverted, 3 = concerned, 4 = reported
            reviewInfo: Object, // The information about the review, e.g. the user who approved/reverted/concerned/reported
            reviewDate: Date, // The date the revision was reviewed last
            reviewSource: String, // The source of the review, e.g. Teyora Website or manually added
        });

        console.log("Established Revision collection");

        // Discussions collection - stores discussions, participants, and the messages in the discussion
        const Discussion = mongoose.model('Discussion', {
            teyoraDiscussionID: String, // The discussion ID, used to identify the discussion on Teyora
            discussionPrivacy: Number, // The privacy of the discussion, e.g. 0 = public, 1 = participants only, 2 = hidden except for admins
            discussionOwner: String, // The userID of the user who created the discussion
            discussionCategory: String, // The category of the discussion, e.g. "General"
            discussionTitle: String, // The title of the discussion
            discussionParticipants: Array, // The user ID participants of the discussion
            discussionMessages: Array, // The messages in the discussion, including who sent the message,
                                        // the message, and the date, and who's seen it
            lastActive: Date, // The last time the discussion was active
            isLocked: Boolean, // Whether the discussion is locked or not
        });

        console.log("Established Discussion collection");

        // Warning log - stores warnings submitted through Teyora, and the associated revisions
        const WarningLog = mongoose.model('WarningLog', {
            teyoraWarningID: String, // The warning ID, used to identify the warning on Teyora
            warningType: String, // The type of warning, e.g. "Spam"
            warningActor: String, // The userID of the user who submitted the warning
            associatedRevisions: Array, // The teyoraRevisionIDs associated with the warning
            warningInfo: Object, // The information about the warning, e.g. the user who submitted the warning
            warningDate: Date, // The date the warning was submitted
            undone: Boolean, // Whether the warning has been undone or not
            undoDate: Date, // The date the warning was undone
            undoInfo: Object, // The information about the undo, e.g. the user who undid the warning
        });

        console.log("Established WarningLog collection");

        // Workspace collection - stores workspaces
        const Workspace = mongoose.model('Workspace', {
            teyoraWorkspaceID: String, // The workspace ID, used to identify the workspace on Teyora
            workspaceOwner: String, // The userID of the user who owns the workspace
            workspaceName: String, // The name of the workspace
            workspaceDescription: String, // The description of the workspace
            workspaceParticipants: Array, // The user ID participants of the workspace
            workspaceIcon: String, // The icon of the workspace
            workspaceConfig: Object, // The config of the workspace
            workspaceCreationDate: Date, // The date the workspace was created
            workspaceLastModified: Date, // The date the workspace was last modified
            workspaceLastActive: Date, // The date the workspace was last active
            workspaceIsLocked: Boolean, // Whether the workspace is locked or not
            workspaceIsPublic: Boolean, // Whether the workspace is public or not
            workspaceIsDeleted: Boolean, // Whether the workspace is deleted or not
            workspaceIsJoinable: Boolean, // Whether the workspace is joinable or invite only
        });

        console.log("Established Workspace collection");

        // Shared Watchlist collection - stores shared watchlists
        const SharedWatchlist = mongoose.model('SharedWatchlist', {
            teyoraSharedWatchlistID: String, // The shared watchlist ID, used to identify the shared watchlist on Teyora
            sharedWatchlistOwner: String, // The userID of the user who owns the shared watchlist
            sharedWatchlistName: String, // The name of the shared watchlist
            sharedWatchlistDescription: String, // The description of the shared watchlist
            sharedWatchlistParticipants: Array, // The user ID participants of the shared watchlist
            sharedWatchlistIcon: String, // The icon of the shared watchlist
            sharedWatchlistConfig: Object, // The config of the shared watchlist
            sharedWatchlistCreationDate: Date, // The date the shared watchlist was created
            sharedWatchlistLastModified: Date, // The date the shared watchlist was last modified
            sharedWatchlistLastActive: Date, // The date the shared watchlist was last active
            sharedWatchlistIsLocked: Boolean, // Whether the shared watchlist is locked or not
            sharedWatchlistIsPublic: Boolean, // Whether the shared watchlist is public or not
            sharedWatchlistIsDeleted: Boolean, // Whether the shared watchlist is deleted or not
            sharedWatchlistIsJoinable: Boolean, // Whether the shared watchlist is joinable or invite only
        });

        console.log("Established SharedWatchlist collection");

        // All the collections have been created, move to auth
        console.log("All collections created! Now moving to database auth...");

    } catch (err) {
        console.error(err);
        console.log('Error connecting to mongoDB');
        console.log('Please make sure mongoDB is running and try again');
        return;
    }
}