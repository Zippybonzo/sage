import { allowed } from "../../../helpers/rateLimit";
import UserAuth from "../../../helpers/UserAuth";
import APIRouter from "../../APIRouter";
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
            LockedUsersCanRun: true, // No eligibility for this, used in First Time Setup
        },
        okayRoute: async (r: AuthedRouteExit) => {
            const { req, res, db, CRI } = r;

            if (typeof req.query.wikiID !== "string") {
                res.status(400).json({ error: "errors:server.badRequest" });
                return;
            }

            if (!allowed(`unlock:${CRI.user.userID}`, 10)) {
                res.status(429).json({ error: "errors:server.tooManyRequests" });
                return;
            }

            try {
                const user = await UserAuth.unlockUser(db, APIRouter.wmfOAuth, CRI, req.query.wikiID);
                res.status(200).json({ ...user, permissions: await props.extensions.permissions.of(user) });
            } catch (error) {
                // An issue occured with the wiki
                console.error(error);
                res.status(500).json({ error: "errors:server.internal" });
            }
        },
    });
    await route.run(props.req, props.res);
};