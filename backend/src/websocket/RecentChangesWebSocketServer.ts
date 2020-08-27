import WebSocket, {ServerOptions} from "ws";
import WSMS from "../../../common/src/ws/WebSocketMessageSerializer";
import WebSocketMessageType from "../../../common/src/ws/WebSocketMessageType";
import {RW_BACKEND_IDENTIFIER, RW_BACKEND_VERSION, RW_FRONTEND_VERSION} from "../../../common/src/Constants";
import {RW_GIT_HASH} from "../../../common/src/DynamicConstants";
import Logger from "bunyan";
import {
    WSClientHandshakeMessage, WSErrorMessage,
    WSHandshakeVersionMismatchMessage,
    WSHanshakeFinishMessage, WSServerHandshakeMessage, WSWikiSwitchMessage
} from "../../../common/src/ws/WebSocketMessage";

export interface WebSocketInfo {
     // Might add token info, etc. related to socket here
    authenticated: boolean; // Turn this into steps later.
    socket: WebSocket;
    wiki: string;
}

export default class RecentChangesWebSocketServer {

    websockets : WebSocketInfo[] = [];

    private _activeWikis : string[] = [];

    get activeWikis() : string[] {
        return this._activeWikis;
    }

    private readonly log : Logger;
    private wss : WebSocket.Server;

    constructor(log : Logger, options : ServerOptions) {
        this.log = log;
        this.wss = new WebSocket.Server(options);

        this.wss.on("connection", (ws: WebSocket) => {
            ws.on("message", (message: string) => {
                this.wsConnectionMessage(ws, message);
            });
            // Lots of other things on `ws.on`. Just add them in when you need them,
            // and follow the same format.
            this.wsConnectionOpen(ws);
        });
        this.wss.on("close", (ws: WebSocket)=> {
            this.wsConnectionClose(ws);
        });
    }

    /**
     * Asynchronously broadcasts a message to all shards.
     * @param message The message to send.
     * @param filter A filter to test against the websocket before sending.
     */
    async wsBroadcast(message : string, filter? : (wsi : WebSocketInfo) => boolean) : Promise<void> {
        this.log.trace("Broadcasting message...", {
            message: message,
            targets: this.websockets.filter(filter).length
        });
        for (const socketInfo of this.websockets) {
            // noinspection ES6MissingAwait
            (async () => {
                if (socketInfo.authenticated && (filter == null || filter(socketInfo))) {
                    socketInfo.socket.send(message);
                }
            })();
        }
    }

    wsConnectionOpen(ws : WebSocket) : void {
        this.log.info(`Connection established with ${ws.url}`);
        ws.send(WSMS.serialize({
            type: WebSocketMessageType.Handshake,
            payload: {
                serverVersion: RW_BACKEND_VERSION,
                serverIdentifier: RW_BACKEND_IDENTIFIER,
                serverCommitHash: RW_GIT_HASH
            }
        } as WSServerHandshakeMessage));
        // Await return handshake before acknowledging other messages. Like a start codon (biology).
        // After acknowledging the connection:
        this.websockets.push({
            authenticated: false,
            "socket": ws,
            "wiki": "all"
        });
    }

    wsConnectionClose(ws : WebSocket) : void {
        this.log.info(`Connection closed with "${ws.url}".`);
        this.websockets = this.websockets.filter(s => s.socket !== ws); // remove our closed socket from the list
    }

    wsConnectionMessage(ws : WebSocket, rawMessage : string) : void {
        // When a connection is made, the socket needs to select a Wiki for filtering, this is done by sending it, if none is defined then traffic from all Wikis will be sent
        // Below matches our socket in the array and swaps its wiki
        const socketInfo = this.websockets[this.websockets.findIndex(s => s.socket === ws)];
        const message = WSMS.deserialize(rawMessage);

        if (!socketInfo.authenticated && message.type !== WebSocketMessageType.Handshake) {
            ws.send(WSMS.serialize({
                type: WebSocketMessageType.Error,
                payload: {
                    fatal: true,
                    reason: "Non-handshake message received before authentication."
                }
            } as WSErrorMessage));
            ws.terminate();
            return;
        }

        switch (message.type) {
            case WebSocketMessageType.Handshake: {
                const handshakeMessage : WSClientHandshakeMessage = (message as WSClientHandshakeMessage);
                if (handshakeMessage.payload.clientVersion !== RW_FRONTEND_VERSION) {
                    ws.send(WSMS.serialize({
                        type: WebSocketMessageType.Error,
                        payload: {
                            fatal: true,
                            clientVersion: handshakeMessage.payload.clientVersion,
                            serverVersion: RW_BACKEND_VERSION,
                            serverIdentifier: RW_BACKEND_IDENTIFIER,
                            serverCommitHash: RW_GIT_HASH,
                        }
                    } as WSHandshakeVersionMismatchMessage));
                    ws.close();
                } else {
                    socketInfo.authenticated = true;
                    if (handshakeMessage.payload.clientCommitHash !== RW_GIT_HASH) {
                        this.log.debug(`Git commit hash mismatch for "${ws.url}". Connection possibly unstable.`);
                        ws.send(WSMS.serialize({
                            type: WebSocketMessageType.FinishHandshake,
                            payload: {
                                warnings: (handshakeMessage.payload.clientCommitHash !== RW_GIT_HASH ? [
                                    "Git hash mismatch. Connection may be unstable."
                                ] : [])
                            }
                        } as WSHanshakeFinishMessage));
                    }
                }
                break;
            }
            case WebSocketMessageType.WikiSwitch: {
                socketInfo.wiki = (message as WSWikiSwitchMessage).payload.wiki;
                this.log.info(`Websocket "${ws}" changed wiki to: ${socketInfo.wiki}`);

                // Update active wikis
                this._activeWikis = [...new Set(this.websockets.map(ws => ws.wiki))];

                break;
            }
        }
    }

}