import express, {Express} from "express";
import {Server} from "http";

export default class RedWarnBackendServer {

    app : Express;
    server : Server;

    async start() : Promise<void> {
        this.app = express();
        this.app.get("/", (req : Express.Request, res) => {
            res.send("Welcome to RedWarn, gamer. :sunglasses:");
        });

        this.server = this.app.listen(45990);

        console.log("Listening on port 45990.");
    }

    async shutdown() : Promise<void> {
        this.server.close();
    }

}

const rwBackendServer = new RedWarnBackendServer();
rwBackendServer.start();