import { UserEntry } from "../../../backend/src/db/dbcollections/user";

export default class AuthorizationManager {

    /**
     * Gets the current user (also checks if logged in)
     **/
    public async getUser() : Promise<UserEntry | any> {
        // Todo: Check if token present, if so try to get profile and if this fails reauth is needed.
        // TODO: Restructure needed
        return new Promise((resolve, reject) => {
            // Send a request to the server to get the user
            fetch("/api/user/info").then(response => { 
                // If not authed don't send user info
                if (response.status === 401) resolve(null); else response.json().then(data => {
                    console.log(data);
                    resolve(data);
                });
            }).catch(err => {
                // Request error that should be handled
                console.error(err);
                reject(err);
            });
        });
    }

    /**
     * Begin OAuth2 login
     *
     * @return {*}  {string}
     * @memberof AuthorizationManager
     */
    public beginAuthorizationFlow() : string {
        return "example";
    }

    /**
     * Checks if the current user is suspended from using Teyora
     *
     * @return {*}  {boolean}
     * @memberof AuthorizationManager
     */
    public hasAccountSuspended() : boolean {
        return false;
    }

    /**
     * Gets the rights state from the server, typically this is something like "Blah made account at 10pm"
     * but will have important messages such as suspension reasons/durations etc.
     * Human readable.
     *
     * @return {*}  {boolean}
     * @memberof AuthorizationManager
     */
    public getRightsState() : string {
        return "This feature is not working :p";
    }

    /**
     * Checks if the current user has a profile set up
     *
     * @return {*}  {boolean}
     * @memberof AuthorizationManager
     */
    public hasProfile() : boolean {
        return false;
    }

}