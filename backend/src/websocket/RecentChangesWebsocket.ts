import WebSocket, {ServerOptions} from "ws";
import WSMS from "../../../common/src/ws/WebSocketMessageSerializer";
import WebSocketMessageType from "../../../common/src/ws/WebSocketMessageType";
import {RW_BACKEND_IDENTIFIER, RW_BACKEND_VERSION} from "../../../common/src/Constants";
import {RW_GIT_HASH} from "../../../common/src/DynamicConstants";
import Logger from "bunyan";

// Now for the event stream things
// Removed the node-fetch since it was not being used and lint was killing me.
// BTW Ed, use Axios instead please, since it's much more safe for backend. It's basically
// the same as node-fetch except with better security (and cross-browser support for frontend).
import EventSource from "eventsource"; 

export default class RecentChangesWebsocket {

    private readonly log : Logger;
    
    private websocketServer : WebSocket.Server;
    private websockets : WebSocket[];

    constructor(log : Logger, options : ServerOptions) {
        this.log = log;
        this.websocketServer = new WebSocket.Server(options);

        this.websocketServer.on("connection", (ws: WebSocket) => {
            ws.on("message", (message: string) => {
                this.wsConnectionMessage(ws, message);
            });
            // Lots of other things on `ws.on`. Just add them in when you need them,
            // and follow the same format.
            this.wsConnectionOpen(ws);
        });
        this.websocketServer.on("close", (ws) => {
            this.wsServerClose();
        });
    }

    wsConnectionOpen(ws : WebSocket) : void {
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
        // After acknowledging the connection:
        this.websockets.push(ws);
    }
    
    wsConnectionClose(ws : WebSocket) : void {
        this.log.info("Connection closed.");
        this.websockets = this.websockets.filter(s => s !== ws);
        // Await return handshake before acknowledging other messages. Like a start codon (biology).
    }

    wsConnectionMessage(ws : WebSocket, message : string) : void {
        this.log.info(`Message from socket: ${message}`);
    }

}