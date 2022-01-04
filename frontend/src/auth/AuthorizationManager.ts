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
                if (response.status === 403) {
                    // Account is probably locked, no point continuing as they'd just be an error
                    window.location.replace("/api/logout");
                }
                if (response.status !== 200) resolve(null); else response.json().then(data => {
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


}