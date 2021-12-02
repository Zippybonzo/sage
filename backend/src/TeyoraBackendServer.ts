import path from "path";
import express from "express";
import Logger from "bunyan";
import bformat from "bunyan-format";
import mongoose from "mongoose";
import * as mongoDBCreds from "../db/databaseCredentials.json";
import moment from "moment";
import * as http from "http";
import { AddressInfo } from "net";
import {
    TY_BACKEND_IDENTIFIER,
    TY_DEBUG
} from "../../common/src/Constants";
import {TY_ROOT_PATH} from "../../common/src/backend/BackendConstants";
import { User } from "./DBTypes";
import WebSocketServer from "./websocket/WebSocketServer";
import WMFFeedObserver from "./events/WMFFeedObserver";
import APIRouter from "./api/APIRouter";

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

    /** The mongoose database connection. **/
    private db : mongoose.Connection;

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
        this.routers["api"] = new APIRouter().getRouter();
        
        return Object.values(this.routers);
    }

    /**
     * Creates an Express app and assigns the proper middleware.
     */
    async initializeExpressServer() : Promise<void> {
        // This starts the express server
        this.app = express();

        //this.app.use(expressUserAgent.express());
        //this.app.use(cookieParser());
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
        this.log.info(`[!] Teyora Backend Server started on ${moment().format()}.`);
        this.log.info(`Teyora Backend v${TY_BACKEND_IDENTIFIER}`);

        let environmentOK;
        if ((environmentOK = this.verifyEnvironment()) !== true) {
            this.log.fatal(`Cannot continue startup. Reason: ${environmentOK}`);
        }

        // Log into the database
        this.log.info("Connecting to database...");
        const uri = `mongodb://${mongoDBCreds.username}:${mongoDBCreds.password}@localhost:27017`;
        const adminDB = await mongoose.connect(uri); // We don't store this globablly as this is the admin DB.
        this.db = adminDB.connection.useDb("teyora"); // Use the Teyora DB.

        // Verify the DB is set up correctly by finding the SuperOverlord
        const UserModel = this.db.model<User>("users", new Schema({
            username: String,
            password: String,
            isAdmin: Boolean
            }));
        const SuperOverlord:User = await UserModel.findOne({ userID: "SuperOverlord" });

        if (SuperOverlord == null) {
            this.log.fatal("Cannot continue startup. SuperOverlord not found in database. Try setting up the database again.");
        }

        this.log.info("Database connection successful. SuperOverlord is: " + SuperOverlord.username);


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