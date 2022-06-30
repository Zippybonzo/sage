/*
    The integrity manager prevents the user or extensions from modifying
    user privileges on the user side, mainly for non-approved users.
*/

import Teyora from "../App";
import * as React from "react";
import i18n from "../i18n";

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

    private async tick() {
        // Check if current user privileges have changed
        const currentPrivileges = {
            isAdmin: Teyora.TY.CurrentUser.isAdmin,
            isSuspended: Teyora.TY.CurrentUser.isSuspended,
            isVerified: Teyora.TY.CurrentUser.isVerified,
            isApproved: Teyora.TY.CurrentUser.isApproved,
            isLocked: Teyora.TY.CurrentUser.isLocked,
            isOverlord: Teyora.TY.CurrentUser.isOverlord
        };

        // If the privileges have changed, stop everything
        if (JSON.stringify(currentPrivileges) !== JSON.stringify(this.expectedPrivileges)) {
            const { t } = i18n;

            function Crasher(): JSX.Element {
                throw new Error(t("errors:im.checkFail"));
            }

            // Clown music :)
            const audio = new Audio("https://upload.wikimedia.org/wikipedia/commons/6/6d/Scott_Joplin_-_04_-_The_Entertainer_1902_piano_roll.mp3");
            audio.play();

            // Don't crash for 30 seconds (we'll get 3 clown musics)
            setTimeout(() => {
                Teyora.TY.setState({activeWindow: (
                    <Crasher />
                )});
            }, 30000);

        }
    }

    constructor() {
        if (Teyora.TY.CurrentUser == null) return; // Don't run if not logged in
        // Set the expected privileges based on the current user
        this.expectedPrivileges = {
            isAdmin: Teyora.TY.CurrentUser.isAdmin,
            isSuspended: Teyora.TY.CurrentUser.isSuspended,
            isVerified: Teyora.TY.CurrentUser.isVerified,
            isApproved: Teyora.TY.CurrentUser.isApproved,
            isLocked: Teyora.TY.CurrentUser.isLocked,
            isOverlord: Teyora.TY.CurrentUser.isOverlord
        };

        setInterval(() => this.tick(), 5000);
    }
}