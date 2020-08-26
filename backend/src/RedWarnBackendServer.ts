import path from "path";
import express from "express";
import Logger from "bunyan";
import moment from "moment";
import * as http from "http";
import { AddressInfo } from "net";

import {RW_BACKEND_IDENTIFIER, RW_DEBUG, RW_BACKEND_RC_SOURCE_URL, RW_BACKEND_RC_DELAY, RW_ORES_SUPPORTED_WIKIS} from "../../common/src/Constants";
import {RW_ROOT_PATH} from "../../common/src/backend/BackendConstants";
import RecentChangesWebsocketServer from "./websocket/RecentChangesWebsocketServer";

// Now for the event stream things
import EventSource from "eventsource"; 
// eslint-disable-next-line @typescript-eslint/no-var-requires
import axios from "axios";

/**
 * The RedWarn Backend server. This is where the magic happens.
 */
export default class RedWarnBackendServer {

    log : Logger;
    app : express.Express;
    startTime : number;

    recentChangesWebsocket : RecentChangesWebsocket;

    private httpListener? : http.Server;
    private routers : { [key : string] : express.Router } = {};

    constructor() {
        this.log = Logger.createLogger({
            name: "RedWarn Backend",
            src: true,
            streams: [
                {
                    level: RW_DEBUG ? "trace" : "info",
                    stream: process.stdout
                }
            ]
        });
    }

    /**
     * Verify environment variables.
     *
     * @returns `true` on success, `string` with reason on failure.
     */
    verifyEnvironment() : true | string {
        if (RW_ROOT_PATH == null)
            return "RedWarn root path cannot be found. Is RedWarn in the right directory, or is the anchor file present?";
        return true;
    }

    /**
     * Start up the Express routers to be used.
     */
    async initializeExpressRouters() : Promise<express.Router[]> {
        this.routers["socket_fallback"] = express.Router();

        this.routers["socket_fallback"]
            .get("/ws", (req, res) => {
                res.status(503);
                res.send();
            });

        return Object.values(this.routers);
    }

    /**
     * Creates an Express app and assigns the proper middleware.
     */
    async initializeExpressServer() : Promise<void> {
        this.app = express();

        //this.app.use(expressUserAgent.express());
        //this.app.use(cookieParser());
        this.app.use(express.json());
        this.app.use(express.urlencoded({ extended: true }));

        for (const router of (await this.initializeExpressRouters()))
            this.app.use(router);

        this.app.use("/", express.static(path.resolve(RW_ROOT_PATH, "static")));
    }

    async initializeWebsocketServer() : Promise<void> {

        this.recentChangesWebsocket = new RecentChangesWebsocketServer(this.log, {
            server: this.httpListener,
            path: "/ws/recent_changes"
        });

    }

    /**
     * Starts the RedWarn Backend Server.
     */
    async startup() : Promise<void> {
        this.startTime = Date.now();
        this.log.info(`[!] RedWarn Backend Server started on ${moment().format()}.`);
        this.log.info(`RedWarn Backend v${RW_BACKEND_IDENTIFIER}`);

        let environmentOK;
        if ((environmentOK = this.verifyEnvironment()) !== true) {
            this.log.fatal(`Cannot continue startup. Reason: ${environmentOK}`);
        }

        // Create the Express app and respective routers.
        this.log.info("Creating the Express server...");
        await this.initializeExpressServer();

        // Wikimedia Cloud will automatically encrypt internet requests, so we
        // don't need to worry about running HTTPS. This is a HTTP server that
        // only runs locally and is normally firewalled anyway
        this.log.info(`Running HTTP listener on port ${process.env.PORT}...`);
        this.httpListener = http.createServer(this.app);
        this.httpListener.listen(process.env.PORT, async () => {
            this.log.info(`HTTP is listening on port ${
                (this.httpListener.address() as AddressInfo).port
            }.`);
        });

        // Create the WSS after the thing initializes.
        await this.initializeWebsocketServer();
    }

    /**
     * Stops the RedWarn Backend Server.
     */
    async shutdown() : Promise<void> {
        if (this.httpListener != null && this.httpListener.listening) {
            this.log.info("Shutting down web server...");

            if (this.httpListener != null)
                this.httpListener.close();

            this.log.info("Web server closed.");
        }

        this.log.info();
        this.log.info(`Total Execution Time: ${moment(Date.now() - this.startTime).format()}`);
        this.log.info();
        this.log.info(`Shutdown complete (${moment().format()})`);
    }

}

// main code
const rwBackendServer = new RedWarnBackendServer();
rwBackendServer.startup();

// Connect to event server for recent changes feed - change console log later
const eventSource = new EventSource(RW_BACKEND_RC_SOURCE_URL);

// eslint-disable-next-line prefer-const
let recentChangesCache: any = {}; // set with keys for each wiki with array

console.log(`Connecting to WMF RC EventStreams at ${RW_BACKEND_RC_SOURCE_URL}`);
eventSource.onopen = () => console.log("Connected to WMF recent changes feed"); // change to do more stuff later :p
eventSource.onerror = e => console.error("Error :(", e); // change later ofc

// Cache processing fun and socket serving
const recentChangesCacheServe = ()=>{
    for (const wiki in recentChangesCache) { // for each cached wiki
        if (Object.prototype.hasOwnProperty.call(recentChangesCache, wiki)) {
            // We only need to process a cache if a client is actually connected to it, else we can skip
            if (rwBackendServer.recentChangesWebsocket.websockets.findIndex(s=>s.wiki == wiki) === -1) { // if index not found, i.e. no connections for this wiki
                // Clear this cache to keep memory use down, and to not hold what we don't need.
                recentChangesCache[wiki] = [];
                continue; // EXIT to next wiki
            }

            // Vars
            const wikiCache = recentChangesCache[wiki];

            if (wikiCache.length < 1) continue; // if nothing in queue, skip

            const wikiAPIURL = wikiCache[0].server_url + wikiCache[0].server_script_path + "/api.php"; // API URL for this wiki (for user info)
            const wikiSupportsORES = RW_ORES_SUPPORTED_WIKIS.includes(wiki); // whether or not the wiki supports ORES

            // Clear out cache to make sure newer requests aren't lost
            recentChangesCache[wiki] = [];

            // Assemble an array of users to get info from API
            const wikiCacheUsers = wikiCache.map((c:any)=>c.user);

            // Request user info from MediaWiki API action=query&list=users&ususers=${userArray.join("|")}&usprop=groups%7Ceditcount&format=json
            axios.get(wikiAPIURL, {
                params:{
                    "format" : "json",
                    "action" : "query",
                    "list": "users",

                    "ususers": wikiCacheUsers.join("|"), // join together with pipe for multiparam
                    "usprop": ["groups", "editcount"].join("|") // get these properties
                }
            })
                .then(resp=>{
                    // Request success! Just pull the JSON from it
                    const r = resp.data;

                    // Function to finally spit out to appropriate sockets
                    const changesToOutput = ()=>{
                        // eslint-disable-next-line prefer-const
                        let finalFormattedResponses:any[] = [];
                        
                        wikiCache.forEach((change:any) => { // for each edit
                            finalFormattedResponses.push({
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
                    
                                ORESEnabled: (change.ORES != null), // whether or not ORES is enabled on this Wiki would be checked earlier, if this value is still null then no ORES
                                ORESData: change.ORES
                            });
                        });

                        // Now send to all appropriate sockets
                        rwBackendServer.recentChangesWebsocket.websockets.forEach((s)=>{
                            // Only continue if this socket is intrested in this edit
                            if ((s.wiki == wiki) || (s.wiki == "all") )
                                s.socket.send(JSON.stringify(finalFormattedResponses));
                        });

                    };

                    // Assign values per response for all edits with matching editor
                    wikiCache.forEach((el:any, i:number)=>{
                        const editorInfo = r.query.users[r.query.users.findIndex((s:any)=>s.name == wikiCache.user)];
                        if (editorInfo == null) return; // if we don't have this info, skip
                        // Apply values to our cache
                        wikiCache[i].userEC = editorInfo.editcount; // edit count
                        wikiCache[i].userGroups = editorInfo.groups; // groups
                    });


                    // Check if ORES, if not, send sockets (see above function)
                    if (!wikiSupportsORES) {
                        changesToOutput();
                    } else {
                        // Get revids for ORES request 
                        const revIDs = wikiCache.map((c:any)=>c.revision.new);
                        // Now request for ORES
                        axios.get(`https://ores.wikimedia.org/v3/scores/${wiki}`, {
                            params: {
                                "revids" : revIDs.join("|")
                            }
                        })
                            .then((respORES) => {
                                const ORESd = respORES.data[wiki].scores;

                                // Respons got, iterate and match revisions :)
                                wikiCache.forEach((el:any, i:number)=>{
                                    const ORESinfo = ORESd[el.revision.new]; // match revision with ORES
                                    if (ORESinfo == null) return; // skip if not defined, client will handle accordingly
                                    // Apply values to our cache
                                    wikiCache[i].ORES = respORES.data; // edit count
                                }); 
                                
                                // Finally, output the reponses
                                changesToOutput();
                            })
                            .catch(function (error) {
                                // handle error
                                console.error(error);
                            });
                    }
                    
                })
                .catch(error=>{
                    // handle error
                    console.error(error);
                });

        }
    }
};

// Set timeout for cache processing
setInterval(recentChangesCacheServe, RW_BACKEND_RC_DELAY);

// On event message
eventSource.onmessage = (event:any)=>{
    // get parsed JSON for this revision
    const editInfo = JSON.parse(event.data); 
    if (editInfo.type !== "edit") return; // if not edit type, skip. Other type intergration TODO.
    // Put our wiki into the cache
    if (recentChangesCache[editInfo.wiki] == null) recentChangesCache[editInfo.wiki] = []; // if wiki array doesn't exist, make it
    recentChangesCache[editInfo.wiki].push(editInfo); // push our edit into the cache

    // DO ALL PROCESSING IN CACHE SECTION
};
