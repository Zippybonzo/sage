import WebSocket from "ws";

interface WebSocketInfo {

    // Might add token info, etc. related to socket here
    authenticated: boolean;
    socket: WebSocket;

    targetWikis?: string[];
    associatedUser?: string; // User ID logged into the socket

}

export default WebSocketInfo;