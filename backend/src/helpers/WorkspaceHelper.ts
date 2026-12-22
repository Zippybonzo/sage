import { and, eq, getTableColumns, inArray } from "drizzle-orm";
import { WorkspaceEntry, workspaceParticipants, workspaces } from "../db/schema";
import SageDB from "../db/SageDB";

export interface WorkspaceMeta {
    sageWorkspaceID: string;
    workspaceOwner: string;
    workspaceName: string;
    workspaceDescription: string;
    workspaceParticipants: string[];
    workspaceLastActive: Date;
    workspaceIsLocked: boolean;
    workspaceIsPublic: boolean;
    workspaceIsDeleted: boolean;
}

export default class WorkspaceHelper {
    public static async createWorkspace(
        db: SageDB,
        workspaceName: string,
        workspaceDescription: string,
        workspaceOwner: string,
    ) : Promise<string> {
        // Get the users current workspace count
        const WorkspaceMetas = await WorkspaceHelper.getWorkspaces(db, workspaceOwner);

        // Filter workspaces that are deleted and aren't owned by the user
        const WorkspacesCount: WorkspaceMeta[] = WorkspaceMetas.filter((meta) => {
            return !meta.workspaceIsDeleted && meta.workspaceOwner === workspaceOwner;
        });

        if (WorkspacesCount.length >= 100) {
            throw new Error("You have reached the maximum number of workspaces");
        }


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

        await db.client.transaction(async (tx) => {
            await tx.insert(workspaces).values({
                sageWorkspaceID: workspaceID,
                workspaceOwner,
                workspaceName,
                workspaceDescription,
                workspaceConfig: {},
                workspaceCreationDate: new Date(),
                workspaceLastModified: new Date(),
                workspaceLastActive: new Date(),
            });
            // By default make the workspace only for the owner
            await tx.insert(workspaceParticipants).values({
                sageWorkspaceID: workspaceID,
                userID: workspaceOwner,
            });
        });

        return workspaceID;
    }

    public static async getWorkspaces(db: SageDB, userID: string) : Promise<WorkspaceMeta[]> {
        // Only workspaces the user both owns and participates in (sharing isn't implemented yet)
        const entries = await db.client.select(getTableColumns(workspaces))
            .from(workspaces)
            .innerJoin(workspaceParticipants, and(
                eq(workspaceParticipants.sageWorkspaceID, workspaces.sageWorkspaceID),
                eq(workspaceParticipants.userID, userID),
            ))
            .where(eq(workspaces.workspaceOwner, userID));

        const participants = await WorkspaceHelper.getParticipants(db, entries.map(e => e.sageWorkspaceID));

        return entries.map((entry) => ({
            sageWorkspaceID: entry.sageWorkspaceID,
            workspaceOwner: entry.workspaceOwner,
            workspaceName: entry.workspaceName,
            workspaceDescription: entry.workspaceDescription,
            workspaceParticipants: participants[entry.sageWorkspaceID] ?? [],
            workspaceLastActive: entry.workspaceLastActive,
            workspaceIsLocked: entry.workspaceIsLocked,
            workspaceIsPublic: entry.workspaceIsPublic,
            workspaceIsDeleted: entry.workspaceIsDeleted,
        }));
    }

    /*
        Get workspace from DB - here we already only check if the user has access to the workspace
        otherwise, no results to the query means that it doesn't exist to the user
        Even for admins they need to let themselves in to the workspace FIRST and
        can't just find it by ID
    */
    public static async getWorkspace(db: SageDB, workspaceID: string, userID: string) : Promise<WorkspaceEntry> {
        const [entry] = await db.client.select(getTableColumns(workspaces))
            .from(workspaces)
            .innerJoin(workspaceParticipants, and(
                eq(workspaceParticipants.sageWorkspaceID, workspaces.sageWorkspaceID),
                eq(workspaceParticipants.userID, userID),
            ))
            .where(and(
                eq(workspaces.sageWorkspaceID, workspaceID),
                eq(workspaces.workspaceOwner, userID),
            ))
            .limit(1);

        if (!entry) throw new Error("Workspace not found under this user");

        const participants = await WorkspaceHelper.getParticipants(db, [workspaceID]);
        return { ...entry, workspaceParticipants: participants[workspaceID] };
    }

    // Participant user IDs, keyed by workspace ID
    private static async getParticipants(db: SageDB, workspaceIDs: string[]) : Promise<Record<string, string[]>> {
        const result: Record<string, string[]> = {};
        if (workspaceIDs.length === 0) return result;

        const rows = await db.client.select().from(workspaceParticipants)
            .where(inArray(workspaceParticipants.sageWorkspaceID, workspaceIDs));
        for (const row of rows) (result[row.sageWorkspaceID] ??= []).push(row.userID);

        return result;
    }
}
