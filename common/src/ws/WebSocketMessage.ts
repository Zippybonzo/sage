import WebSocketMessageType from "./WebSocketMessageType";

interface WebSocketMessage {

    type : WebSocketMessageType;
    payload : any;

}

export default WebSocketMessage;