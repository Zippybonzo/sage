import WebSocket, {ServerOptions} from "ws";
import WSMS from "../../../common/src/ws/WebSocketMessageSerializer";
import WebSocketMessageType from "../../../common/src/ws/WebSocketMessageType";
import {RW_BACKEND_IDENTIFIER, RW_BACKEND_VERSION} from "../../../common/src/Constants";
import {RW_GIT_HASH} from "../../../common/src/DynamicConstants";
import Logger from "bunyan";

// Now for the event stream things
import fetch from "node-fetch";
import EventSource from "eventsource"; 

export default class RecentChangesWebsocket {

    private readonly log : Logger;
    private websocketServer : WebSocket.Server;

    constructor(log : Logger, options : ServerOptions) {
        this.log = log;
        this.websocketServer = new WebSocket.Server(options);

        // If only `this` could be set from `.on()`...
        this.websocketServer.on("connection", (ws: WebSocket) => {
            ws.on("message", (message: string) => {
                this.wsConnectionMessage(ws, message);
            });
            // Lots of other things on `ws.on`. Just add them in when you need them,
            // and follow the same format.
            this.wsConnectionStart(ws);
        });
        this.websocketServer.on("close", () => {
            this.wsServerClose();
        });
    }

    wsServerClose() : void {
        this.log.info("Websocket server closed.");
    }

    wsConnectionStart(ws : WebSocket) : void {
        this.log.info("Connection established.");
        ws.send(WSMS.serialize({
            type: WebSocketMessageType.Handshake,
            payload: {
                serverVersion: RW_BACKEND_VERSION,
                serverIdentifier: RW_BACKEND_IDENTIFIER,
                serverCommitVersion: RW_GIT_HASH
            }
        }));
        // Await return handshake before acknowledging other messages. Like a start codon (biology).
    }

    wsConnectionMessage(ws : WebSocket, message : string) : void {
        this.log.info(`Message from socket: ${message}`);
    }

}