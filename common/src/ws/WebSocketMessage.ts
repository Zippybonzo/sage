import WebSocketMessageType from "./WebSocketMessageType";
import MWRecentChange from "../objects/MWRecentChange";

interface WebSocketMessage {

    type : WebSocketMessageType;
    payload : any;

}

export interface WSServerHandshakeMessage extends WebSocketMessage {

    type: WebSocketMessageType.Handshake;
    payload: {
        serverVersion: string,
        serverIdentifier: string,
        serverCommitHash: string
    };

}

export interface WSClientHandshakeMessage extends WebSocketMessage {

    type: WebSocketMessageType.Handshake;
    payload: {
        clientVersion: string,
        clientIdentifier: string,
        clientCommitHash: string
    };

}

export interface WSErrorMessage extends WebSocketMessage {

    type: WebSocketMessageType.Error;
    payload: {
        fatal: boolean,
        reason: string | Error
    };

}

export interface WSHandshakeVersionMismatchMessage extends WSErrorMessage {

    type: WebSocketMessageType.Error;
    payload: {
        fatal: true,
        reason: "Client and server version mismatch.",
        clientVersion: string,
        serverVersion: string,
        serverIdentifier: string,
        serverCommitHash: string
    };

}

export interface WSHanshakeFinishMessage extends WebSocketMessage {

    type: WebSocketMessageType.FinishHandshake;
    payload: {
        warnings: string[]
    };

}

export interface WSWikiSwitchMessage extends WebSocketMessage {

    type: WebSocketMessageType.WikiSwitch;
    payload: {
        wiki: string
    };

}

export interface WSRecentChangeMessage extends WebSocketMessage {

    type: WebSocketMessageType.RecentChange;
    payload: {
        change: MWRecentChange
    };

}

export default WebSocketMessage;