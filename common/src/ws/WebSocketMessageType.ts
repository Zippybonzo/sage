enum WebSocketMessageType {

    Invalid = -1, // Internal only
    Handshake,
    FinishHandshake, // Only server can send.
    Disconnect,
    Error,
    Ping,
    // Please decide which other types will exist.

    // RC-related messages
    // RecentChange,
    // UpdateChange
    Talkback,
    WikiSwitch,

    RecentChange

}

export default WebSocketMessageType;
