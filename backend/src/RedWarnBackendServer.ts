import path from "path";
import express from "express";
import Logger from "bunyan";
import moment from "moment";
import * as http from "http";
import { AddressInfo } from "net";

import {RW_BACKEND_IDENTIFIER, RW_DEBUG} from "../../common/src/Constants";
import {RW_ROOT_PATH} from "../../common/src/backend/BackendConstants";

/**
 * The RedWarn Backend server. This is where the magic happens.
 */
export default class RedWarnBackendServer {

    log : Logger;
    app : express.Express;
    startTime : number;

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
        this.routers["static"] = express.Router();

        this.routers["static"]
            .get("/test", (req, res) => {
                res.send("It worked!");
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

const rwBackendServer = new RedWarnBackendServer();
rwBackendServer.startup();