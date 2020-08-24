export interface RecentChangesPatrolEntry {

    revisionId : string;
    page : string;

    time : number;

    tags : string[];

    editor: {
        id : string,
        username : string
    };

    bytes : number;
    summary : string;

}

export default class RecentChangesPatrolManager {

    entries : { [key : string] : RecentChangesPatrolEntry } = {};

    private entryAddedCallbacks : ((entry : RecentChangesPatrolEntry) => void)[] = [];
    private entryRemovedCallbacks : ((entry : RecentChangesPatrolEntry) => void)[] = [];
    private entryUpdatedCallbacks : ((entry : RecentChangesPatrolEntry) => void)[] = [];

    constructor() {
        // Attach to webhook listener.
        setTimeout(() => {
            this.addEntry({
                revisionId: "12383150134",
                page: "User:Sandbox for user warnings/sandbox",
                time: Date.now(),
                tags: [],
                editor: {
                    id: "13410291203",
                    username: "Sandbox for user warnings"
                },
                bytes: 0,
                summary: "a"
            });
            this.addEntry({
                revisionId: "1238796134",
                page: "List of people who died on the toilet",
                time: Date.now(),
                tags: [],
                editor: {
                    id: "13410291203",
                    username: "Chlod"
                },
                bytes: -124,
                summary: "unsourced"
            });
            this.addEntry({
                revisionId: "15138790134",
                page: "Main Page",
                time: Date.now(),
                tags: [],
                editor: {
                    id: "13410291203",
                    username: "ClueBot NG"
                },
                bytes: 12125,
                summary: "Reverted edits by [[Special:Contributions/127.0.0.1|127.0.0.1]] to last edit by [[User:Ed6767|Ed6767]]."
            });
            this.addEntry({
                revisionId: "1238473134",
                page: "Main Page",
                time: Date.now(),
                tags: [],
                editor: {
                    id: "13410291203",
                    username: "127.0.0.1"
                },
                bytes: -12125,
                summary: "lolololololololololololol"
            });
            this.addEntry({
                revisionId: "1238142154",
                page: "Wikipedia:RedWarn",
                time: Date.now(),
                tags: [],
                editor: {
                    id: "13410291203",
                    username: "Ed6767"
                },
                bytes: 501,
                summary: "added content(?)"
            });
        }, 1000);
    }

    enumerate() : RecentChangesPatrolEntry[] {
        return Object.values(this.entries).sort((a, b) => b.time - a.time);
    }

    registerCallback(
        action : "add" | "remove" | "update",
        callback : ((entry : RecentChangesPatrolEntry) => void)) : void {
        switch(action) {
            case "add":
                this.entryAddedCallbacks.push(callback);
                break;
            case "remove":
                this.entryRemovedCallbacks.push(callback);
                break;
            case "update":
                this.entryUpdatedCallbacks.push(callback);
                break;
        }
    }

    deregisterCallback(
        action : "add" | "remove" | "update",
        callback : ((entry : RecentChangesPatrolEntry) => void)) : void {
        switch(action) {
            case "add":
                this.entryAddedCallbacks = this.entryAddedCallbacks.filter(c => c !== callback);
                break;
            case "remove":
                this.entryRemovedCallbacks = this.entryRemovedCallbacks.filter(c => c !== callback);
                break;
            case "update":
                this.entryUpdatedCallbacks = this.entryUpdatedCallbacks.filter(c => c !== callback);
                break;
        }
    }

    addEntry(entry : RecentChangesPatrolEntry) : void {
        if (this.entries[entry.revisionId] !== entry) {
            const oldEntry = this.entries[entry.revisionId];
            this.entries[entry.revisionId] = entry;
            if (oldEntry != null)
                for (const e of this.entryUpdatedCallbacks) e(entry);
        }
        for (const e of this.entryAddedCallbacks) e(entry);
    }

    removeEntry(entry : RecentChangesPatrolEntry) : void {
        if (this.entries[entry.revisionId] != null) {
            delete this.entries[entry.revisionId];
            for (const e of this.entryRemovedCallbacks) e(entry);
        }
    }

}