export interface RecentChangesPatrolEntry {

    revisionId : string;
    page : string;

    tags : string[];

    editor: {
        id : string,
        username : string
    };

    bytes : number;
    summary : string;

}