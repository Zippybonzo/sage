/*
User objects as the API returns them
*/

export interface UserProfile { // This is only observed if the editor is approved
    nickname?: string,
    bio?: string,
    profilePicture?: string,
}

export interface ProfileEntry {
    userID: string,
    username: string,
    profile: UserProfile,
}

export interface UserEntry {
    userID: string,
    username: string,
    userSource: string,
    preferredLocale: string | null,
    lastOnline: string,
    isAdmin: boolean,
    isSuspended: boolean,
    isVerified: boolean,
    isApproved: boolean,
    isLocked: boolean,
    isOverlord: boolean,
    creationDate: string,
    creationSource: string,
    permissions: string[],
}
