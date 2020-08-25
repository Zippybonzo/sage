import WebSocketMessage from "./WebSocketMessage";

export default class WebSocketMessageSerializer {

    // basically just JSON.stringify with extra steps.
    static serialize(message : WebSocketMessage) : string{
        return JSON.stringify(message);
    }

    static deserialize?(message : string) : WebSocketMessage {
        // todo type checking
        return JSON.parse(message);
    }

}