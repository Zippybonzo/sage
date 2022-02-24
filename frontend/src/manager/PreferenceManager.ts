import TeyoraUI from "../ui/TeyoraUI";
import i18n from "../i18n";
import { LocalisedButtons } from "../ui/LocalisedButtons";

export default class PreferenceManager {
    // Gets and sets preferences for the current user
    private PreferenceValues: { [key: string]: any } = {};

    private PreferenceChangesQueue: { [key: string]: any } = {};

    public async refreshPreferences(): Promise<void> {
        // Fetch /api/user/preferences
        // Set the values
        try {
            await fetch("/api/user/preferences").then(response => {
                if (response.status !== 200) {
                    throw new Error("Failed to fetch preferences (server error?)");
                }
                this.PreferenceValues = response.json();
            });
        } catch (error) {
            const { t } = i18n;
            const lB = LocalisedButtons();
            // Inform the user that the preferences couldn't be fetched and ask them to refresh
            // or log out and back in again
            console.error(error);
            const errorDialogResult = await TeyoraUI.showAlertBox(t("ui:loadPreferencesError.message"), t("ui:loadPreferencesError.title"), [
                lB.LOGOUT,
                lB.RELOAD
            ]);

            if (errorDialogResult === lB.LOGOUT) {
                // Logout 
                TeyoraUI.confirmLogout();
            } else {
                // Refresh the page
                window.location.reload();
            }
        }
    }

    public async getPreference(key: string, defaultValue: any = null): Promise<any> {
        return this.PreferenceValues[key] || defaultValue;
    }

    public async setPreference(key: string, value: any): Promise<any> {
        this.PreferenceChangesQueue[key] = value;
    }

    public async commitPreferences() {
        // It'd send the changes to the server from the queue
    }

}