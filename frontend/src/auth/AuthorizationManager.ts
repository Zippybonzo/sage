export default class AuthorizationManager {

    // Once we're done with OAuth, modify this class.
    //
    // I'm also gonna have to ask the other developers to work on this, as I obviously have no access
    // to the OAuth keys for Teyora.
    //
    // Also, don't forget the do's and don'ts of saving OAuth keys.
    // - CA

    /**
     * Checks if the current user is authorized and has an available access key in storage.
     *
     * @returns `true` if the current user is authorized, `false` if not.
     **/
    public isAuthorized() : boolean {
        // Todo: Check if token present, if so try to get profile and if this fails reauth is needed.
        return false; // Testing value.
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