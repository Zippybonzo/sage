import UserAuth from "../../../helpers/UserAuth";
import AuthedRoute, { AuthedRouteExit } from "../../AuthedRoute";
import { RouteParams } from "../RouteDefs";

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
            LockedUsersCanRun: false, // Users must be unlocked before prefs can be set or retrieved
        },
        okayRoute: async (r: AuthedRouteExit) => {
            const { req, res, db, CRI } = r;
            // Update the user's preferences
            const preferences = await UserAuth.setUserPreferencesNPV(db, CRI.user, req.body);
            res.status(200).json(preferences);
        },
    });
    await route.run(props.req, props.res);
};