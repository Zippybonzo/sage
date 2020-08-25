import WebSocket, {ServerOptions} from "ws";
import WSMS from "../../../common/src/ws/WebSocketMessageSerializer";
import WebSocketMessageType from "../../../common/src/ws/WebSocketMessageType";
import {RW_BACKEND_IDENTIFIER, RW_BACKEND_VERSION} from "../../../common/src/Constants";
import {RW_GIT_HASH} from "../../../common/src/DynamicConstants";
import Logger from "bunyan";

export default class RecentChangesWebsocket {

    private readonly log : Logger;
    
    private websocketServer : WebSocket.Server;
    websockets : ({ // Might add token info, etc. related to socket here
        socket: WebSocket;
        wiki: string;
    })[] = [];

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
        this.websocketServer.on("close", (ws: WebSocket)=> {
            this.wsConnectionClose(ws);
        });
    }

    wsConnectionOpen(ws : WebSocket) : void {
        this.log.info(`Connection established from ${ws.url}`);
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
        this.websockets.push({
            "socket": ws,
            "wiki": "all"
        });
    }
    
    wsConnectionClose(ws : WebSocket) : void {
        this.log.info("Connection closed.");
        this.websockets = this.websockets.filter(s => s.socket !== ws); // remove our closed socket from the list
        // Await return handshake before acknowledging other messages. Like a start codon (biology).
    }

    wsConnectionMessage(ws : WebSocket, message : string) : void {
        // When a connection is made, the socket needs to select a Wiki for filtering, this is done by sending it, if none is defined then traffic from all Wikis will be sent
        // Below matches our socket in the array and swaps its wiki
        this.websockets[this.websockets.findIndex(s=>s.socket===ws)].wiki = message;
        this.log.info(`Socket changed wiki to: ${message}`);
    }

}