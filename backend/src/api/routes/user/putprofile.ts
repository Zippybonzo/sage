import { hasPermission } from "../../../../../common/src/permissions";
import { ProfilePictures } from "../../../../../common/src/profilePictures";
import { UserProfile } from "../../../db/schema";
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
            LockedUsersCanRun: false, // Users must be unlocked before they can move forward
        },
        okayRoute: async (r: AuthedRouteExit) => {
            const { req, res, db, CRI } = r;
            const customise = hasPermission(await props.extensions.permissions.of(CRI.user), "profile.customise");

            const text = (value: unknown, longest: number) => typeof value === "string" && value.trim().length <= longest ? value.trim() : "";
            const newProfile: UserProfile = {
                bio: customise ? text(req.body.bio, 240) : "",
                nickname: customise ? text(req.body.nickname, 40) : "",
                profilePicture: ProfilePictures.includes(req.body.profilePicture) ? req.body.profilePicture : "",
            };

            // Update the user
            
            const profile = await UserAuth.setUserProfileNPV(db, CRI.user, newProfile);

            res.status(200).json(profile);
        },
    });
    await route.run(props.req, props.res);
};