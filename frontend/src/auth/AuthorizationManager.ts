import { i as dbUser } from "../../../backend/src/db/dbcollections/user";

export default class AuthorizationManager {

    /**
     * Gets the current user (also checks if logged in)
     **/
    public async getUser() : Promise<dbUser | any> {
        // Todo: Check if token present, if so try to get profile and if this fails reauth is needed.
        
        // Send a request to the server to get the user
        fetch("/api/user/info").then(response => { 
            console.log(response);
        }).catch(err => {
            // Probably just unauthed, they'll deal with this later
            return err;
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