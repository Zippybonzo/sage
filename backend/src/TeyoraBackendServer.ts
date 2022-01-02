import path from "path";
import express from "express";
import cookieParser from "cookie-parser";
import Logger from "bunyan";
import bformat from "bunyan-format";
import moment from "moment";
import * as http from "http";
import { AddressInfo } from "net";
import {
    TY_BACKEND_IDENTIFIER,
    TY_DEBUG
} from "../../common/src/Constants";
import {TY_ROOT_PATH} from "../../common/src/backend/BackendConstants";
import WebSocketServer from "./websocket/WebSocketServer";
import WMFFeedObserver from "./events/WMFFeedObserver";
import APIRouter from "./api/APIRouter";
import TeyoraDB from "./db/TeyoraDB";
import { UserEntry } from "./db/dbcollections/user";
import { MangoResponse } from "nano";

/**
 * The Teyora Backend server. This is where the magic happens.
 */
export default class TeyoraBackendServer {

    /** The `bunyan` logger. **/
    public log : Logger;
    /** The timestamp when the TYB Server started. **/
    startTime : number;

    /** The Express application **/
    private app : express.Express;

    /** The current TeyoraDB **/
    public db : TeyoraDB;

    /** The {@link WebSocketServer} for this Teyora Backend server. **/
    private TeyoraWebsocketServer : WebSocketServer;

    /**
     *  A collection of observers mapped by name.
     *
     *  An observer is a class which either listens to events or regularly checks an
     *  endpoint, and updates whatever components need updating when the observer
     *  detects a change.
     **/
    private observers: Record<string, any> = {}; // No parent class for observers yet.

    /**
     *  The HTTP listener.
     *
     *  Note to homebrew Teyora operators: If you want Teyora to use HTTPS,
     *  you can do that by using {@link https.Server} instead.
     **/
    private httpListener? : http.Server;
    /**
     * The Teyora routers.
     *
     * Each router is responsible for an action on a certain group of endpoints. For
     * exaple, all request in the `/api` path will be passed to the API router. This
     * way, certain middleware can be isolated to specific parts of the server.
     **/
    private routers : { [key : string] : express.Router } = {};

    /**
     * Creates a new TeyoraBackendServer.
     */
    constructor() {
        // Set the `bunyan` log.
        // Still debating whether a filestream log is required.
        const formatOut = bformat({ outputMode: "short" });
        this.log = Logger.createLogger({
            name: "Teyora Backend",
            src: true,
            streams: [
                {
                    level: TY_DEBUG ? "debug" : "info",
                    stream: formatOut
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
        if (TY_ROOT_PATH == null)
            return "Teyora root path cannot be found. Is Teyora in the right directory, or is the anchor file present?";
        return true;
    }

    /**
     * Start up the Express routers to be used.
     */
    async initializeExpressRouters() : Promise<express.Router[]> {

        // Socket fallback router, for when the client is not using WebSockets
        // on a websocket API.
        this.routers["socket_fallback"] = express.Router();

        this.routers["socket_fallback"]
            .get("/ws", (req, res) => {
                // Send an invalid request status
                res.status(400);
                res.send();
            });
        
        
        // API router
        this.routers["api"] = new APIRouter(this.db).getRouter();
        
        return Object.values(this.routers);
    }

    /**
     * Creates an Express app and assigns the proper middleware.
     */
    async initializeExpressServer() : Promise<void> {
        // This starts the express server
        this.app = express();
        this.app.use(cookieParser());
        //this.app.use(expressUserAgent.express());
        this.app.use(express.json());
        this.app.use(express.urlencoded({ extended: true }));

        for (const router of (await this.initializeExpressRouters()))
            this.app.use(router);

        this.app.use("/", express.static(path.resolve(TY_ROOT_PATH, "static")));
    }

    async initializeWebsocketServer() : Promise<void> {

        this.TeyoraWebsocketServer = new WebSocketServer(this.log, {
            server: this.httpListener,
            path: "/ws/teyora"
        });

    }

    async initializeWikipediaObservers() : Promise<void> {
        this.observers["wmf_feed"] =
            new WMFFeedObserver(
                this.log,
                this.TeyoraWebsocketServer,
            );

        this.observers["wmf_feed"].beginListening();
    }

    /**
     * Starts the Teyora Backend Server.
     */
    async startup() : Promise<void> {
        this.startTime = Date.now();
        this.log.info(`[!] Teyora Backend Server started at ${moment().format()}.`);
        this.log.info(`Teyora Backend v${TY_BACKEND_IDENTIFIER}`);

        let environmentOK;
        if ((environmentOK = this.verifyEnvironment()) !== true) {
            this.log.fatal(`Cannot continue startup. Reason: ${environmentOK}`);
        }

        // Log into the database
        this.log.info("Connecting to database...");
        this.log.info("If this takes too long, press CTRL-C to stop the server, then check your database is online and confirgured correctly and try again.");
        this.db = new TeyoraDB();
        await this.db.connect();

        // Find superoverlord
        const SuperOverlordQ: MangoResponse<UserEntry> = await this.db.User.find({
            "selector": {
                "username": "SuperOverlord"
            }
        });

        if (SuperOverlordQ.docs.length === 0) {
            this.log.warn("Database connection successful, however the SuperOverlord was not found. The first user to log in will be made the SuperOverlord.");
        } else if (SuperOverlordQ.docs.length > 1) {
            this.log.error("The SuperOverlord is not unique. This is a serious security issue. Log into Fauxton and correct the issue.");
            return;
        } else {
            this.log.info("Database connection successful. SuperOverlord is: " + SuperOverlordQ.docs[0].username);
        }

        // Create the Express app and respective routers.
        this.log.info("Creating the Express server...");
        await this.initializeExpressServer();

        // Wikimedia Cloud will automatically encrypt internet requests, so we
        // don't need to worry about running HTTPS. This is a HTTP server that
        // only runs locally and is normally firewalled anyway
        this.log.info(`Running HTTP listener on port ${process.env.PORT ?? 45990}...`);
        this.httpListener = http.createServer(this.app);
        this.httpListener.listen(process.env.PORT ?? 45990, async () => {
            this.log.info(`HTTP is listening on port ${
                (this.httpListener.address() as AddressInfo).port
            }.`);
        });

        // Create the WSS after the thing initializes.
        await this.initializeWebsocketServer();

        // Create all Wikipedia-related listeners and the like.
        await this.initializeWikipediaObservers();
    }

    /**
     * Stops the Teyora Backend Server.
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
const rwBackendServer = new TeyoraBackendServer();
rwBackendServer.startup();