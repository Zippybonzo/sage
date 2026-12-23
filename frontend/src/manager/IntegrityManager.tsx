/*
    The integrity manager prevents the user or extensions from modifying
    user privileges on the user side, mainly for non-approved users.

    This also checks if the users session is still valid (every minute or so).
    This keeps our "online status" indicator up to date.
*/

import Sage from "../App";
import * as React from "react";
import i18n from "../i18n";
import SageUI from "../ui/SageUI";
import { LocalisedButtons } from "../ui/LocalisedButtons";

interface iPrivileges {
    isAdmin: boolean;
    isSuspended: boolean;
    isVerified: boolean;
    isApproved: boolean;
    isLocked: boolean;
    isOverlord: boolean;
}

export default class IntegrityManager {
    private expectedPrivileges: iPrivileges;

    private async tickProtection() {
        // Check if current user privileges have changed
        const currentPrivileges = {
            isAdmin: Sage.SG.CurrentUser.isAdmin,
            isSuspended: Sage.SG.CurrentUser.isSuspended,
            isVerified: Sage.SG.CurrentUser.isVerified,
            isApproved: Sage.SG.CurrentUser.isApproved,
            isLocked: Sage.SG.CurrentUser.isLocked,
            isOverlord: Sage.SG.CurrentUser.isOverlord
        };

        // If the privileges have changed, stop everything
        if (JSON.stringify(currentPrivileges) !== JSON.stringify(this.expectedPrivileges)) {
            const { t } = i18n;

            // eslint-disable-next-line no-inner-declarations
            function Crasher(): JSX.Element {
                throw new Error(t("errors:im.checkFail"));
            }

            Sage.SG.setState({
                activeWindow: (
                    <Crasher />
                )
            });


        }
    }

    private async checkSessionTick() {
        const { t } = i18n;
        const lB = LocalisedButtons();
        // Check if the session is still valid by making a request to get current user
        try {
            const thisUser = await Sage.SG.authManager.getUser(true); // true so we don't redirect
            if (thisUser == null) {
                throw new Error("User not found");
            }

            // If the user is not the same as the current user, reload the page
            if (thisUser.userID !== Sage.SG.CurrentUser.userID) {
                await SageUI.showAlertBox(t("errors:im.otherUserLoggedIn"));
                window.location.reload();
                return;
            }

            // If the user has been suspended reload the page
            if (thisUser.isSuspended) {
                Sage.SG.setState({
                    activeWindow: (
                        <h1>{t("errors:im.suspended")}</h1>
                    )
                });
                window.location.reload();
                return;
            }

            // If any other rights have changed warn the user
            if (thisUser.isAdmin !== Sage.SG.CurrentUser.isAdmin ||
                thisUser.isVerified !== Sage.SG.CurrentUser.isVerified ||
                thisUser.isApproved !== Sage.SG.CurrentUser.isApproved ||
                thisUser.isLocked !== Sage.SG.CurrentUser.isLocked ||
                thisUser.isOverlord !== Sage.SG.CurrentUser.isOverlord ||
                String([...thisUser.permissions].sort()) !== String([...Sage.SG.CurrentUser.permissions].sort())) {
                await SageUI.showAlertBox(t("errors:im.privilegesChanged"));
                return;
            }

            // All checks passed, we can rerun the tick
            setTimeout(() => this.checkSessionTick(), 60000);
        } catch (error) {
            // Warn the user if the session is invalid and get them to sign in again

            const result = await SageUI.showAlertBox(t("errors:im.sessionInvalid.message"), t("errors:im.sessionInvalid.title"), [
                lB.LOGIN,
                lB.RETRY
            ]);

            if (result === lB.LOGIN) {
                // Open the reauthorisation endpoint (/api/oauth/wmf/redirect?after=closetab)
                // in a new window
                window.open("/api/oauth/wmf/redirect?after=closetab", "_blank");
                return;
            }

            // Retry the check after 5 seconds
            setTimeout(() => this.checkSessionTick(), 5000);
        }
    }

    constructor() {
        if (Sage.SG.CurrentUser == null) return; // Don't run if not logged in
        if (Sage.SG.CurrentUser.isSuspended) return; // Don't run if suspended

        // Set the expected privileges based on the current user
        this.expectedPrivileges = {
            isAdmin: Sage.SG.CurrentUser.isAdmin,
            isSuspended: Sage.SG.CurrentUser.isSuspended,
            isVerified: Sage.SG.CurrentUser.isVerified,
            isApproved: Sage.SG.CurrentUser.isApproved,
            isLocked: Sage.SG.CurrentUser.isLocked,
            isOverlord: Sage.SG.CurrentUser.isOverlord
        };

        setInterval(() => this.tickProtection(), 5000);
        setTimeout(() => this.checkSessionTick(), 30000);
    }
}