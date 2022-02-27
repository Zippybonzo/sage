import { WorkspaceEntry } from "../db/dbcollections/workspace";
import TeyoraDB from "../db/TeyoraDB";

export default class WorkspaceHelper {
    public static async createWorkspace(
        db: TeyoraDB,
        workspaceName: string,
        workspaceDescription: string,
        workspaceOwner: string,
    ) : Promise<string> {
        // TODO: MAKE SURE THE REQUEST IS DENIED IF THE USER IS IN MORE THAN 100 WORKSPACES

        // Verify that the workspace name is not longer than 50 characters or shorter then 10 characters
        if (workspaceName.length > 50 || workspaceName.length < 10) {
            throw new Error("Workspace name must be between 10 and 50 characters long");
        }

        // Verify that the workspace description is not longer than 1500 characters or shorter then 10 characters
        if (workspaceDescription.length > 1500 || workspaceDescription.length < 10) {
            throw new Error("Workspace description must be between 10 and 1500 characters long");
        }

        // Generate a random workspace ID
        const workspaceID = Math.random().toString(36).substring(2, 15);

        await db.Workspace.insert(new WorkspaceEntry(
            workspaceID,
            workspaceOwner,
            workspaceName,
            workspaceDescription,
            [ workspaceOwner ],
            {},
            new Date(),
            new Date(),
            new Date(),
            // By default make the workspace only for the owner
            false,
            false,
            false,
            false,
        ));

        return workspaceID;
    }
}