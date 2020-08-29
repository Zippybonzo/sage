import WSMS from "../../../common/src/ws/WebSocketMessageSerializer";
import {Direction, messageMatcherServerToClient} from "../../../common/src/ws/WebSocketMessage";
import {RW_FRONTEND_IDENTIFIER, RW_FRONTEND_VERSION} from "../../../common/src/Constants";
import {RW_GIT_HASH} from "../../../common/src/DynamicConstants";
import SettingsManager from "../settings/SettingsManager";
import RecentChangesPatrolManager from "../patrol/RecentChangesPatrolManager";
import RedWarn from "../App";
import {SnackbarHandler} from "../ui/components/SnackbarHandler";

export default class RecentChangesWebSocketClient {

    ws : WebSocket;
    patrolManager : RecentChangesPatrolManager;

    constructor(ws : WebSocket, patrolManager : RecentChangesPatrolManager) {
        this.ws = ws;
        this.patrolManager = patrolManager;

        this.ws.addEventListener("message", (messageEvent) => {
            this.wsConnectionMessage(messageEvent);
        });

        this.ws.addEventListener("close", () => {
            (RedWarn.rw.snackbarHandler as SnackbarHandler)
                .showSnackbar(
                    "The RedWarn connection was been closed.",
                    { variant: "error" }
                );
        });

        this.ws.addEventListener("open", () => {
            console.log("Opened websocket connection.");
            console.log("Sending handshake...");

            ws.send(WSMS.serializeClient({
                direction: Direction.ClientToServer,
                type: "handshake",
                clientVersion: RW_FRONTEND_VERSION,
                clientIdentifier: RW_FRONTEND_IDENTIFIER,
                clientCommitHash: RW_GIT_HASH
            }));
        });
    }

    messageMatcher = messageMatcherServerToClient<void>({
        handshake: (message) => {
            console.log(`Connected to RedWarn Backend v${message.serverIdentifier}`);
            (RedWarn.rw.snackbarHandler as SnackbarHandler)
                .showSnackbar("Established connection with RedWarn.", { variant: "success" });
        },
        handshakedone: (message) => {
            if (message.warnings.length !== 0) {
                console.warn("Handshake warnings caught.");
                console.dir(message.warnings);
            }

            this.ws.send(WSMS.serializeClient({
                direction: Direction.ClientToServer,
                type: "wikiswitch",
                wiki: SettingsManager.settings.activeWikis
            }));
        },
        error: (message) => {
            console.error("Websocket experienced error.");
            if (message.fatal) {
                console.error("RCWebSocket error was fatal. Won't continue without user intervention.");
                // TODO Show popup to user.
            } else {
                console.error(message.reason);
                console.dir(message.extra);
                (RedWarn.rw.snackbarHandler as SnackbarHandler)
                    .showSnackbar(
                        "The RedWarn connection reported an error.",
                        { variant: "error" }
                    );
            }
        },
        recentchange: (message) => {
            this.patrolManager.addEntry(message.change);
        }
    });

    wsConnectionMessage(messageEvent : MessageEvent) : void {
        this.messageMatcher(WSMS.deserializeClient(messageEvent.data));
    }

}