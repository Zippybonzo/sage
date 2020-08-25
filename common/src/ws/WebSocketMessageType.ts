enum WebSocketMessageType {

    Handshake,
    Disconnect,
    Ping,
    // Please decide which other types will exist.

    // RC-related messages
    // RecentChange,
    // UpdateChange
    Talkback

}

export default WebSocketMessageType;