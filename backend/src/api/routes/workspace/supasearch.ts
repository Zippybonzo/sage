import { WorkspaceEntry } from "../../../db/dbcollections/workspace";
import WorkspaceHelper from "../../../helpers/WorkspaceHelper";
import { WikiSupport } from "../../../info/wikis/WikiSupport";
import APIRouter from "../../APIRouter";
import AuthedRoute, { AuthedRouteExit } from "../../AuthedRoute";
import { RouteParams } from "../RouteDefs";

/**
 * Supasearch
 * Searches all the Wikis in the configuration for the correct workspace to find pages quickly
 * Requires: query, workspaceID
 */

export type SupasearchResults = { [wikiID: string] : {
    [namespace: string] : string[]; // Array of results in the namespace
}};

export default async (props: RouteParams) => {
    const route = new AuthedRoute({
        ...props,
        security: {
            SuperOverlordOnly: false,
            OverlordOnly: false,
            AdminOnly: false,
            VerifiedOnly: false,
            ApprovedUsersOnly: false,
            SuspendedCanRun: false,
            LockedUsersCanRun: false,
        },
        okayRoute: async (r: AuthedRouteExit) => {
            const { db, CRI } = r;
            const { workspaceID, searchQuery } = r.req.body;
            if (!workspaceID || !searchQuery) {
                r.res.status(400).json({
                    error: "No workspace ID or search query provided",
                });
                return;
            }

            try {

                // Let's grab the workspace
                const workspace: WorkspaceEntry = await WorkspaceHelper.getWorkspace(
                    db,
                    workspaceID as string,
                    CRI.user.userID
                );

                if (workspace.workspaceIsLocked) {
                    r.res.status(403).json({
                        error: "Workspace is locked",
                    });
                    return;
                }

                // Okay, now let's grab all the Wiki IDs from the workspace configuration
                const wikiIDs: string[] = workspace.workspaceConfig.wikis;

                // Enforce the limit of max 15 wikis to each workspace
                if (wikiIDs.length > 15) {
                    r.res.status(400).json({
                        error: "Too many wikis in workspace",
                    });
                    return;
                }

                // Record for search result storage
                const wikiSearchResults:SupasearchResults = {};

                // We need an authed Axios as some search results may require authentication
                const authxios = APIRouter.wmfOAuth.getAuthedAxios(CRI.WMFOAuthToken);


                // Let's build the queue of async functions to run
                // Todo: 
                const queue: (()=>Promise<void>)[] = wikiIDs.map(wikiID => {
                    return async () => {
                        // Get the WikiInfo for the wiki
                        const wikiInfo = WikiSupport[wikiID];
                        if (!wikiInfo) {
                            // We obviously can't run on a wiki we have no record of
                            return;
                        }

                        // Make a request to search the wiki
                        const wikiResults = (await authxios.get(`${wikiInfo.url}/w/api.php?action=query&meta=userinfo&uiprop=rights&format=json`)).data;

                    };
                });

                await Promise.all(queue);

                r.res.status(200).json({
                    workspace,
                });
            } catch (error) {
                r.res.status(404).json({
                    error: "Workspace not found",
                });
            }
        },
    });
    route.run(props.req, props.res);
};