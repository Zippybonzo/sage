import { UserEntry } from "../../../common/src/objects/APIEntries";
import { ProfileEntry, UserProfile } from "../../../common/src/objects/APIEntries";
import Sage from "../App";
import SageUI from "../ui/SageUI";

export default class AuthorizationManager {

    /**
     * Gets the current user (also checks if logged in)
     **/
    public async getUser(noExit?: boolean) : Promise<UserEntry | null> {
        // Todo: Check if token present, if so try to get profile and if this fails reauth is needed.
        // TODO: Restructure needed
        return new Promise((resolve, reject) => {
            // Send a request to the server to get the user
            fetch("/api/user/info").then(response => { 
                // If not authed don't send user info
                if (response.status === 403) {
                    // Really weird bug if we get to this point, but it can happens
                    if (!noExit) {
                        SageUI.playSound("notpermitted");

                        // We go back to the primative API
                        (window as any).loadError(`
                        unexpected 403 during getUser whilst loading. The service may be offline?
                        Click <a href="/api/logout">here</a> to log out and try again.`, "LOAD403");
                    }
                    throw new Error("Probably fatal error, 403 during getUser");
                }
                if (response.status !== 200) resolve(null); else response.json().then(data => {
                    resolve(data);
                });
            }).catch(err => {
                // Request error that should be handled
                console.error(err);
                reject(null);
            });
        });
    }

    /**
     * Asks the server to unlock or autoapprove the account
    **/
    public async unlockAccount(wikiID: string) : Promise<UserEntry | null> {
        return new Promise((resolve, reject) => {
            // Send a request to the server to get the user
            fetch("/api/user/unlock?wikiID="+ wikiID).then(response => {
                if (response.status !== 200) reject(response.json());
                else response.json().then((data: UserEntry) => {
                    Sage.SG.CurrentUser = data;
                    resolve(data);
                });
            }).catch(err => {
                // Request error that should be handled
                console.error(err);
                reject(null);
            });
        });
    }

    /**
     * Gets the profile of the user
     */
    public getProfile() : Promise<ProfileEntry> {
        // Todo: Check if token present, if so try to get profile and if this fails reauth is needed.
        // TODO: Restructure needed
        return new Promise((resolve, reject) => {
            // Send a request to the server to get the user
            fetch("/api/user/profile").then(response => { 
                // If not authed don't send user info
                if (response.status === 403) {
                    // Return empty, if the user is suspended they can take a crash
                    resolve({} as ProfileEntry);
                }
                if (response.status !== 200) resolve({} as ProfileEntry); else response.json().then(data => {
                    resolve(data);
                });
            }).catch(err => {
                // Request error that should be handled
                console.error(err);
                reject(null);
            });
        });
    }

    /**
     * Update the profile of the user
     */

    public async updateProfile(profile: UserProfile) : Promise<UserProfile> {
        return new Promise((resolve, reject) => {
            // Send a request to the server to get the user
            fetch("/api/user/profile", {
                method: "PUT", // Get = get this profile, PUT = put (update) thi profile
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(profile)
            }).then(response => { 
                // If not authed don't send user info
                if (response.status === 403) {
                    // Return empty, if the user is suspended they can take a crash
                    reject({});
                }
                if (response.status !== 200) reject({}); else response.json().then((data: UserProfile) => {
                    Sage.SG.CurrentProfile = { ...Sage.SG.CurrentProfile, profile: data };
                    Sage.SG.profileChanges.set(Sage.SG.profileChanges.get() + 1);
                    resolve(data);
                });
            }).catch(err => {
                // Request error that should be handled
                console.error(err);
                reject(null);
            });
        });
    }


}