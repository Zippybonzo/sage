import JWTVerify from "../../../helpers/JWTVerify";
import UserAuth from "../../../helpers/UserAuth";
import APIRouter from "../../APIRouter";
import { OAuthTokens } from "../../WMFOAuthDriver";
import { SAGE_DEBUG } from "../../../../../common/src/Constants";
import { RouteParams } from "../RouteDefs";

export default async (props: RouteParams) => {
    try {
        await logIn(props);
    } catch (error) {
        console.error(error);
        if (!props.res.headersSent) props.res.redirect("/?error=login:siteNotices.loginError");
    }
};

async function logIn(props: RouteParams): Promise<void> {
    const { res, req, db } = props;
    
    const { oauth_verifier: verifier } = req.query;
    if (typeof verifier !== "string" || !req.query.oauth_token || !req.cookies.TEMPOAuthSecret) {
        res.redirect("/?error=login:siteNotices.loginError");
        return;
    }

    const token: OAuthTokens = await APIRouter.wmfOAuth.getToken(
        verifier,
        req.cookies.TEMPOAuthToken,
        req.cookies.TEMPOAuthSecret
    );

    // Clear the cookie
    res.clearCookie("TEMPOAuthSecret");
    res.clearCookie("TEMPOAuthToken");

    if (token.error) {
        res.redirect("/?error=login:siteNotices.loginError");
        return;
    }

    // Get metawiki profile
    const authxios = APIRouter.wmfOAuth.getAuthedAxios(token);
    let profileRequest;
    try {
        profileRequest = (await authxios.get("https://meta.wikimedia.org/w/api.php?action=query&meta=userinfo&format=json")).data;
    } catch (error) {
        console.log(error);
        res.redirect("/?error=login:siteNotices.loginError");
        return;
    } 
    

    const profile = profileRequest.query?.userinfo;
    if (!profile?.name || "anon" in profile) throw new Error("Meta-Wiki did not say who logged in");
    const wmfUsername: string = profile.name;

    // Get the user info
    let userInfo = await UserAuth.getUserNPVByUsername(db,`WMF:${wmfUsername}`);

    // If the user doesn't exist, create it
    if (!userInfo) {
        userInfo = await UserAuth.createUser(db, `WMF:${wmfUsername}`, "Sage WMF Callback API", "WMF");
    } else {
        // The user does exist, so to prevent account hijacking we have to check if this account was renamed prior to
        // the creation of the user of Sage. If it was, we cannot allow the user to login for security reasons.

        // Make a request to the WMF API to get rename logs
        let renameLogs;
        try {
            renameLogs = (await authxios.get(`https://meta.wikimedia.org/w/api.php?${new URLSearchParams({
                action: "query", list: "logevents", letype: "renameuser", lelimit: "1", letitle: `User:${wmfUsername}`, format: "json",
            })}`)).data.query;
        
            if (renameLogs.logevents.length > 0 && renameLogs.logevents[0].params.olduser == wmfUsername) {
                // Compare the action timestamp to the creation timestamp of the user
                const creationTimestamp = new Date(userInfo.creationDate);
                const actionTimestamp = new Date(renameLogs.logevents[0].timestamp);
                if (actionTimestamp > creationTimestamp) {
                    // The user has been renamed since the creation of the user of Sage, so we cannot allow the user to login
                    // Redirect to the issue page
                    res.redirect("/?error=login:siteNotices.renamedAccountIssue");
                    return;
                }
            }
        } catch (error) {
            console.log(error);
            res.redirect("/?error=login:siteNotices.loginError");
            return;
        }
    }
        
    // Make the JWT
    const jwtToken = await JWTVerify.newJWT(userInfo, token);

    // Set a new HttpOnly cookie
    res.cookie("DONOTSHARE_sageJWT", jwtToken, {
        httpOnly: true,
        secure: !SAGE_DEBUG, // Only over HTTPS once deployed
        sameSite: "lax", // We don't set a domain as by default it's the current domain
    });

    // If the user has a "after" cookie, delete it.
    // ONLY handle the after cookie if it has a valid action (add more here).
    // DO NOT add user inputted URL redirection as this may cause a security issue.
    if (req.cookies.TEMPOAuthAfter) {
        const after = req.cookies.TEMPOAuthAfter;
        res.clearCookie("TEMPOAuthAfter");
        if (after === "closetab") {
            // Only works if Sage opened this window. Otherwise, carry on to Sage.
            res.send("<script>window.close(); location.replace('/');</script>");
            return;
        }
    }
        
    // Head to the frontend
    res.redirect("/");
        
    return;
}
