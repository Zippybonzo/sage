const DAY = 24 * 60 * 60 * 1000;

export const DAYS_BEFORE_ASKING = 3;
export const DAYS_AFTER_DECLINE = 14;
export const MAX_NOTE = 1000;

export type RequestStatus = "pending" | "approved" | "declined" | "withdrawn";
export const REVIEW_FILTERS = ["pending", "approved", "declined"] as const;

export interface WikiStanding {
    username: string;
    groups: string[];
    editCount: number;
    registered: string | null;
    block: "full" | "partial" | null;
}

const AUTOMATIC = ["*", "user", "autoconfirmed", "confirmed"];
export const earnedGroups = (groups: string[]): string[] => groups.filter(g => !AUTOMATIC.includes(g));

export function mayAskFrom(joined: Date, declined?: Date | null): Date {
    return new Date(Math.max(joined.getTime() + DAYS_BEFORE_ASKING * DAY, declined ? declined.getTime() + DAYS_AFTER_DECLINE * DAY : 0));
}
