/**
 * Interface that holds the format that Teyora uses for edits and related enumerations.
 **/

export enum TeyoraEditType {
    Edit = "edit",
    New = "new",
    Move = "move",
    Delete = "delete",
    Undelete = "undelete",
    Protect = "protect",
    Unprotect = "unprotect",
    Hide = "hide",
    Unhide = "unhide",
    Block = "block",
    Unblock = "unblock",
};

export interface TeyoraEditInfo {
    wiki: string; // The wiki the edit was made on
    page: string; // The page the edit was made on
    type: TeyoraEditType; // The type of edit
    revID: number; // The revision ID of the edit
    previousRevID: number; // The revision ID of the previous edit
    teyoraRevID: string; // The associated Teyora revision ID (i.e. enwiki_12345)
    user: object;   // The user who made the edit
    editSummary: string; // The edit summary
    editSummaryFormatted: string; // The edit summary, formatted
    timestamp: string; // The timestamp of the edit
    byteDifference: number; // The difference in bytes between the edit and the previous revision
    oresInfo: object; // The ORES info
    minor: boolean; // Whether the edit was minor
    live: boolean; // Whether this came from a live (true) or static (false) feed
    other: object; // Other info for different types of edits
};