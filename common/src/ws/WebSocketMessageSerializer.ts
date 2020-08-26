import WebSocketMessage from "./WebSocketMessage";

export default class WebSocketMessageSerializer {

    static serialize(message : WebSocketMessage) : string{
        return JSON.stringify(message);
    }

    static deserialize(message : string) : WebSocketMessage {
        return JSON.parse(message);
    }

}