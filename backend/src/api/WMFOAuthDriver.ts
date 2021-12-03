// The WMF OAuth2 driver
import { AccessToken, AuthorizationCode } from "simple-oauth2";
import { TY_BACKEND_OAUTH2_CLIENT_ID, TY_BACKEND_OAUTH2_CLIENT_SECRET } from "../../../common/src/backend/BackendSecretConstants";
import { TY_CURRENT_BASE_URL } from "../../../common/src/backend/BackendConstants";

export default class WMFOAuthDriver {

    private client: AuthorizationCode;

    // simple-oauth2 config for the WMF OAuth2 driver
    private config = {
        client: {
            id: TY_BACKEND_OAUTH2_CLIENT_ID,
            secret: TY_BACKEND_OAUTH2_CLIENT_SECRET,
        },
        auth: {
            tokenHost: "https://meta.wikimedia.org",
            tokenPath: "/w/rest.php/oauth2/access_token",
            authorizePath: "/w/rest.php/oauth2/authorize",
        },
    }

    constructor() {
        this.client = new AuthorizationCode(this.config);
    }

    public getAuthURL(): string {
        // Get the OAuth2 URL using the provided client ID and secret
        // Return URL needs to be defined in OAuth config on metawiki
        return this.client.authorizeURL();
    }

    public verifyToken(token: string): Promise<AccessToken> {
        // Verify the token using the provided client ID and secret
        return this.client.getToken({
            code: token,
            // TODO
            // eslint-disable-next-line camelcase
            redirect_uri: `${TY_CURRENT_BASE_URL}/api/oauth/wmf/auth`,
        });
    }   
}