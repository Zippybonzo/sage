import APIRouter from "../../APIRouter";
import { allowed } from "../../../helpers/rateLimit";
import { isToolforge } from "../../../settings";
import { SAGE_DEBUG } from "../../../../../common/src/Constants";
import { RouteParams } from "../RouteDefs";

const COOKIE = { httpOnly: true, sameSite: "lax", secure: !SAGE_DEBUG, maxAge: 15 * 60 * 1000 } as const;

export default async (props: RouteParams) => {
    const { res } = props;
    try {
        if (!allowed(`login:${props.req.ip}`, isToolforge() ? 120 : 20)) throw new Error("Too many logins from one address");
        const authURL = await APIRouter.wmfOAuth.getAuthURL();
        // Store the client secret as a cookie
        res.cookie("TEMPOAuthSecret", authURL.oauthTokenSecret, COOKIE);
        res.cookie("TEMPOAuthToken", authURL.oauthToken, COOKIE);

        // Record the value of the get param "after" if present
        // This handles things like redirects etc.
        if (props.req.query.after === "closetab") res.cookie("TEMPOAuthAfter", "closetab", COOKIE);
        
        res.redirect(authURL.authURL);
    } catch (error) {
        console.error(error);
        res.redirect("/?error=login:siteNotices.loginError");
    }
};