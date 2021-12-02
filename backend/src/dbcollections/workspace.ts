import mongoose from "mongoose";
export interface Workspace extends mongoose.Document {
    teyoraWorkspaceID: string, // The workspace ID, used to identify the workspace on Teyora
    workspaceOwner: string, // The userID of the user who owns the workspace
    workspaceName: string, // The name of the workspace
    workspaceDescription: string, // The description of the workspace
    workspaceParticipants: Array<any>, // The user ID participants of the workspace
    workspaceIcon: string, // The icon of the workspace
    workspaceConfig: any, // The config of the workspace
    workspaceCreationDate: Date, // The date the workspace was created
    workspaceLastModified: Date, // The date the workspace was last modified
    workspaceLastActive: Date, // The date the workspace was last active
    workspaceIsLocked: boolean, // Whether the workspace is locked or not
    workspaceIsPublic: boolean, // Whether the workspace is public or not
    workspaceIsDeleted: boolean, // Whether the workspace is deleted or not
    workspaceIsJoinable: boolean, // Whether the workspace is joinable or invite only
}

export const WorkspaceSchema = new mongoose.Schema({
    teyoraWorkspaceID: {
        type: String,
        required: true,
        unique: true
    },
    workspaceOwner: {
        type: String,
        required: true
    },
    workspaceName: {
        type: String,
        required: true
    },
    workspaceDescription: {
        type: String
    },
    workspaceParticipants: {
        type: Array
    },
    workspaceIcon: {
        type: String
    },
    workspaceConfig: {
        type: Object
    },
    workspaceCreationDate: {
        type: Date,
        required: true
    },
    workspaceLastModified: {
        type: Date,
        required: true
    },
    workspaceLastActive: {
        type: Date,
        required: true
    },
    workspaceIsLocked: {
        type: Boolean,
        required: true,
        default: false
    },
    workspaceIsPublic: {
        type: Boolean,
        required: true,
        default: false
    },
    workspaceIsDeleted: {
        type: Boolean,
        required: true,
        default: false
    },
    workspaceIsJoinable: {
        type: Boolean,
        required: true,
        default: false
    }
});