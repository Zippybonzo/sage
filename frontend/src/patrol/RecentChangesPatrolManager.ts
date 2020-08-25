import { RW_FRONTEND_WIKI } from "../../../common/src/Constants";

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
        // Connect the WMF event stream. In an ideal world, we'd just get directly from our own Kaftka stream, but that's not possible atm :(
        const url = "https://stream.wikimedia.org/v2/stream/recentchange"; //todo: make global const

        console.log(`Connecting to WMF RC EventStreams at ${url}`);

        const eventSource = new EventSource(url);

        // todo: make error-handling solution
        eventSource.onopen = () => console.log("Connected to WMF recent changes feed"); // change to do more stuff later :p
        eventSource.onerror = () => console.error("Error :(", event); // change later ofc

        eventSource.onmessage = (event)=>{ // When a new change is detected - ALL WMF WIKIS
            // event.data will be a JSON string containing the message event.
            const change = JSON.parse(event.data);

            // if this isn't our defined Wiki, return and skip, along with non-edit types for now. No need to waste our time.
            if ((change.wiki != RW_FRONTEND_WIKI) || (change.type != "edit")) return;

            // Push entry out to add
            this.addEntry({
                revisionId: change.revision.new,
                page: change.title,
                time: change.timestamp * 1000, // take seconds unix timestamp to JS millisecond timestamp
                tags: [], // not used
                editor: {
                    id: "13410291203", // not used
                    username: change.user
                },
                bytes: (change.length.new - change.length.old), // calc size difference
                summary: change.parsedcomment
            });
        };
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