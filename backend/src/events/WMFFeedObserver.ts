// Teyora's WMF feed observer, all edits are sent back in callback, which you should ensure is async
// for best performance.
import WikimediaStream, { EventSourceState } from "wikimedia-streams";
import WebSocketServer from "../websocket/WebSocketServer";
import {TeyoraEditType, TeyoraEditInfo} from "../../../common/src/objects/TeyoraEditInfo";
import { TY_ORES_SUPPORTED_WIKIS } from "../../../common/src/Constants";
import WSMS from "../../../common/src/ws/WebSocketMessageSerializer";
import {Direction} from "../../../common/src/ws/WebSocketMessage";
import Logger from "bunyan";

interface PendingORESEdit {
    wiki: string;
    waitingSince: number; // Waiting since is used to timeout edits that don't get a score and send them anyway
    editInfo: TeyoraEditInfo;
}

export default class WMFFeedObserver {

    stream : WikimediaStream;

    private log : Logger;
    private callbacks : ((change : TeyoraEditInfo) => void)[] = [];

    private wss : WebSocketServer;

    get status() : EventSourceState {
        return this.stream == null ? -1 : this.stream.status;
    }

    constructor(
        log: Logger,
        wss: WebSocketServer,
        autoListen = false
    ) {
        this.log = log;
        this.wss = wss;

        if (autoListen) {
            this.beginListening();
        }
    }

    public addObserverCallback(callback : (change : TeyoraEditInfo) => void) : number {
        return this.callbacks.push(callback);
    }

    public removeObserverCallback(callback : (change : TeyoraEditInfo) => void) : void {
        this.callbacks = this.callbacks.filter(c => c !== callback);
    }

    beginListening() : void {
        this.stream = new WikimediaStream([
            "page-create", // Page creations
            "page-delete", // Page deletions
            "page-links-change", // Page link changes (TODO: not exactly sure what this does)
            "page-move", // Page moves
            "page-properties-change", // Page property changes - again not too sure on this
            "page-undelete", // Page restorations
            "revision-create", // Edits
            "revision-score", // ORES
            // "mediawiki.revision-visibility-change" // Used to hide revisions when they are deleted - see notes
        
            // We don't support recentchange as it's redundant
        ]);

        this.stream.on("open", () => {
            this.log.info("Wikimedia Recent Changes feed opened.");
        });
        this.stream.on("error", (e : ErrorEvent) => {
            this.log.error(e, "An issue occurred while opening the WMF Recent Changes feed.");
        });

        // Dispatch the edits to the callbacks and websocket

        const dispatch = async (editInfo:TeyoraEditInfo) => {
            // Send off in the websocket
            await this.wss.wsBroadcast(
                WSMS.serializeServer({
                    direction: Direction.ServerToClient,
                    type: "liveEdit", // Demonstrates an edit that is coming in live, rather than static edits
                    change: editInfo
                }),
                wsi => {
                    // A function that filters based on web socket info
                    // This allows for expaning the websocket to include more information later, but for now
                    // we just filter based on the wiki
                    return wsi.targetWikis.includes(editInfo.wiki);
                },
            );
        };


        // ----- EVENTS -----

        // Create a "preFlightChecks" function that checks if the Wiki has active listeners
        const preFlightChecks = (data : any) : boolean => {
            // Todo, some performance optimization here later
            // i.e. if wiki is unused, don't bother processing it

            // If we've gotten here, we're good to go.
            return true;
        };

        // Create a map of pending ORES edits
        // eslint-disable-next-line prefer-const
        let pendingORESEdits: { [key: string]: PendingORESEdit } = {};

        // Edits
        this.stream.on("revision-create", async (data) => {
            // Preflight check
            if (!preFlightChecks(data)) return;
            // Check if the revision is from an ORES wiki (temp return)
            if (!TY_ORES_SUPPORTED_WIKIS.includes(data.database)) return; // temp

            // Add edit info to the pending ORES edits
            pendingORESEdits[`${data.database}_${data.rev_id}`] ={
                wiki: data.database,
                waitingSince: Date.now(),
                editInfo: {
                    wiki: data.database,
                    page: data.page_title,
                    type: TeyoraEditType.Edit,
                    revID: data.rev_id,
                    previousRevID: data.rev_parent_id,
                    teyoraRevID: `${data.database}_${data.rev_id}`,
                    user: data.performer,
                    editSummary: data.comment,
                    editSummaryFormatted: data.parsedcomment,
                    timestamp: data.rev_timestamp,
                    byteDifference: data.rev_len,
                    oresInfo: null,
                    minor: data.rev_minor_edit,
                    other: null,
                    live: true
                }
            };
            // console.log(`New ORES supported edit on ${data.database}: ${data.page_title} ${data.rev_id}
            // Queue length: ${Object.keys(pendingORESEdits).length}`);
        });

        // ORES
        this.stream.on("revision-score", async (data) => {
            // Preflight check
            if (!preFlightChecks(data)) return;
            // No need to check ORES as we can only get here with it

            // Get the teyora revision ID
            const teyoraRevID = `${data.database}_${data.rev_id}`;

            // If the revision is not in the pending ORES edits, return
            if (!pendingORESEdits[teyoraRevID]) return;

            // Set the ORES info in the edit info
            pendingORESEdits[teyoraRevID].editInfo.oresInfo = data;

            // // Console log the Queue length
            // console.log(`ORES score for ${teyoraRevID} recieved after ${Date.now() - pendingORESEdits[teyoraRevID].waitingSince}ms
            // Queue length: ${Object.keys(pendingORESEdits).length}`);

            // Dispatch the edit
            await dispatch(pendingORESEdits[teyoraRevID].editInfo);
            // Remove the revision from the pending ORES edits
            delete pendingORESEdits[teyoraRevID];

        });

        // Dispatch the pending ORES edits older than 30 seconds
        setInterval(async () => {
            const keys = Object.keys(pendingORESEdits);
            for (let i = 0; i < keys.length; i++) {
                if (Date.now() - pendingORESEdits[keys[i]].waitingSince > 30000) {
                    // console.log(`TIMEOUT: Dispatching ${keys[i]} without ORES score`);
                    // Dispatch despite lacking ORES details
                    await dispatch(pendingORESEdits[keys[i]].editInfo);
                    delete pendingORESEdits[keys[i]];
                }
            }
            console.log("30 second clear cycle done");
        }, 30000);




        // Create event handles for each stream
        this.stream.on("page-create", async (data) => {
            // Preflight check
            if (!preFlightChecks(data)) return;
            // Do something with the data
        });

        this.stream.on("page-delete", async (data) => {
            // Preflight check
            if (!preFlightChecks(data)) return;
            // Do something with the data
        });

        this.stream.on("page-links-change", async (data) => {
            // Preflight check
            if (!preFlightChecks(data)) return;
            // Do something with the data
        });

        this.stream.on("page-move", async (data) => {
            // Preflight check
            if (!preFlightChecks(data)) return;
            // Do something with the data
        });

        this.stream.on("page-properties-change", async (data) => {
            // Preflight check
            if (!preFlightChecks(data)) return;
            // Do something with the data
        });

        this.stream.on("page-undelete", async (data) => {
            // Preflight check
            if (!preFlightChecks(data)) return;
            // Do something with the data
        });
    }

    stopListening() : void {
        this.stream.close();
        this.log.info("WMF feed observer closed.");
    }

}