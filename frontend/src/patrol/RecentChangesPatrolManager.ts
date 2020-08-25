// Handles getting and returning recent changes for rendering - uses ORES, these compatible wikis are stored in constants

import { RW_FRONTEND_WIKI, RW_FRONTEND_RC_DELAY } from "../../../common/src/Constants";

export interface RecentChangesPatrolEntry {

    revisionId : string;
    page : string;

    time : number;

    editor : {
        username: string,
        editCount: number,
        userGroups: Array<string>
    };

    bytes : number;
    summary : string;

    ORESEnabled : boolean; // whether or not this Wiki has ORES

    ORESData : any; // data from ORES response (object, typescript bug stops using this)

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

        let eventCache: any[] = []; // for ORES, we cache up to 10 revisions, or 2 seconds, whichever is first for x timeout defined in constants, then check ORES and push out

        // Function to convert change data to an output - any again because of different types of changes and ts object bug
        const changeToRCOut = (change:any)=>this.addEntry({
            revisionId: change.revision.new,
            page: change.title,
            time: change.timestamp * 1000, // take seconds unix timestamp to JS millisecond timestamp
            editor: {
                username: change.user,
                editCount: change.userEC,
                userGroups: change.userGroups
            },
            bytes: (change.length.new - change.length.old), // calc size difference
            summary: change.parsedcomment,

            ORESEnabled: (change.ORES == null), // whether or not ORES is enabled on this Wiki would be checked earlier, if this value is still null then no ORES
            ORESData: change.ORES
        });
        

        // Function which handles ORES grabbing
        const oresHandler = ()=>{
            // First pull eventcache into here so no meantime changes get lost
            const eC = eventCache;
            eventCache = []; // clear the current cache to start a new one

            if (eC.length < 1) {setTimeout(oresHandler, RW_FRONTEND_RC_DELAY); return;} // If nothing in the queue, skip
            
            // Let's get info about these users first, assemble into array of usernames
            const userArray = ((a:Array<string>)=>{eC.forEach(c=>a.push(c.user)); return a;})([]); // ik spaghett but basically hands out all the usernames
            // Lets get a request now https://en.wikipedia.org/w/api.php?action=query&list=users&ususers=Example|a&usprop=groups%7Ceditcount&format=json
            // Use Wiki API for this Wiki TODO!!! DO NOT USE THIS, FIXED TO EN WIKI AS A TEST
            fetch(`https://en.wikipedia.org/w/api.php?action=query&list=users&ususers=${userArray.join("|")}&usprop=groups%7Ceditcount&format=json`)
                .then(res => res.json())
                .then((out) => {
                    console.log("Output: ", out);
                }).catch(err => console.error(err));

            // Finally, reset timeout
            setTimeout(oresHandler, RW_FRONTEND_RC_DELAY);
        };

    
        const eventSource = new EventSource(url);
        // todo: make error-handling solution
        eventSource.onopen = () => {console.log("Connected to WMF recent changes feed");setTimeout(oresHandler, RW_FRONTEND_RC_DELAY);}; // change to do more stuff later :p
        eventSource.onerror = () => console.error("Error :(", event); // change later ofc

       

        eventSource.onmessage = (event)=>{ // When a new change is detected - ALL WMF WIKIS
            // event.data will be a JSON string containing the message event.
            const change = JSON.parse(event.data);

            // if this isn't our defined Wiki, return and skip, along with non-edit types for now. No need to waste our time.
            if ((change.wiki != RW_FRONTEND_WIKI) || (change.type != "edit")) return;

            // Add our change to the cache - todo, check if ORES is supported or not
            eventCache.push(change);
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