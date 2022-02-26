import Teyora from "../App";
import i18n from "../i18n";
import TeyoraUI from "../ui/TeyoraUI";

export interface WorkspaceMeta {
    teyoraWorkspaceID: string, // The workspace ID, used to identify the workspace on Teyora
    workspaceOwner: string, // The userID of the user who owns the workspace
    workspaceName: string, // The name of the workspace
    workspaceDescription: string, // The description of the workspace
    workspaceParticipants: Array<string>, // The user ID participants of the workspace
    workspaceCreationDate: Date, // The date the workspace was created
    workspaceLastModified: Date, // The date the workspace was last modified
    workspaceLastActive: Date, // The date the workspace was last active
    workspaceIsLocked: boolean, // Whether the workspace is locked or not
    workspaceIsPublic: boolean, // Whether the workspace is public or not
    workspaceIsDeleted: boolean, // Whether the workspace is deleted or not
    workspaceIsJoinable: boolean, // Whether the workspace is joinable or invite only
}

export default class WorkspaceManager {
    // Unlike others, this is only loaded when needed and not on load

    public workspaces: WorkspaceMeta[]; // Todo: define type
    public hasLoaded = false;

    public async fetchWorkspaceMeta(): Promise<WorkspaceMeta[]> {
        // Todo
        return;
    }

    public async newWorkspace(workspaceTitle: string, workspaceDescription: string): Promise<WorkspaceMeta> {
        if (!Teyora.TY.CurrentUser.isApproved) throw new Error("Approval is required to create a workspace");

        if (!this.hasLoaded) {
            await this.fetchWorkspaceMeta();
        }

        // Basic validation
        if (
            workspaceTitle.length > 50 ||
            workspaceTitle.length < 10 ||
            workspaceDescription.length > 1500 ||
            workspaceDescription.length < 10) {
            throw new Error("Invalid workspace title or description");
        }

        // Do not create if we are in more than 100 workspaces as we would go over the limit
        if (this.workspaces.length >= 100) {
            TeyoraUI.showAlertBox(i18n.t("ui:workspaceSelector.create.maxWorkspaces"), i18n.t("ui:workspaceSelector.create.maxWorkspacesTitle"));
            throw new Error("You have reached the workspace limit");
        }

        

        // Todo
        return;
    }

}