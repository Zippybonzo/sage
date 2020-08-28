import ExpandedMWRecentChange from "../../../common/src/objects/ExpandedMWRecentChange";
import RecentChangesWebSocketClient from "../ws/RecentChangesWebSocketClient";

export default class RecentChangesPatrolManager {

    recentChangeSocketClient : RecentChangesWebSocketClient;
    entries : { [key : string] : ExpandedMWRecentChange } = {};

    private entryAddedCallbacks : ((entry : ExpandedMWRecentChange) => void)[] = [];
    private entryRemovedCallbacks : ((entry : ExpandedMWRecentChange) => void)[] = [];
    private entryUpdatedCallbacks : ((entry : ExpandedMWRecentChange) => void)[] = [];

    constructor() {
        const websocketURL =
            `${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.host}/ws/recent_changes`;
        this.recentChangeSocketClient = new RecentChangesWebSocketClient(
            new WebSocket(websocketURL),
            this
        );
    }

    enumerate() : ExpandedMWRecentChange[] {
        return Object.values(this.entries).sort((a, b) => b.timestamp - a.timestamp);
    }

    registerCallback(
        action : "add" | "remove" | "update",
        callback : ((entry : ExpandedMWRecentChange) => void)) : void {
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

    // Leijurv, save me from this hell.

    deregisterCallback(
        action : "add" | "remove" | "update",
        callback : ((entry : ExpandedMWRecentChange) => void)) : void {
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

    addEntry(entry : ExpandedMWRecentChange) : void {
        if (this.entries[entry.revision.new] !== entry) {
            const oldEntry = this.entries[entry.revision.new];
            this.entries[entry.revision.new] = entry;
            if (oldEntry != null)
                for (const e of this.entryUpdatedCallbacks) e(entry);
        }
        for (const e of this.entryAddedCallbacks) e(entry);
    }

    removeEntry(entry : ExpandedMWRecentChange) : void {
        if (this.entries[entry.revision.new] != null) {
            delete this.entries[entry.revision.new];
            for (const e of this.entryRemovedCallbacks) e(entry);
        }
    }

}