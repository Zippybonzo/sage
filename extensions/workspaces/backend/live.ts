import { HttpError } from "@sage/backend";

const MAX_PER_USER = 15;

interface Connection {
    workspaceID: string;
    userID: string;
    send: (type: string, data: unknown) => void;
}

const connections = new Set<Connection>();

export function online(workspaceID: string): string[] {
    return [...new Set([...connections].filter(c => c.workspaceID === workspaceID).map(c => c.userID))];
}

export function publish(workspaceID: string | null, type: string, data: unknown): void {
    for (const c of connections) if (workspaceID === null || c.workspaceID === workspaceID) c.send(type, data);
}

export function tell(workspaceID: string, userID: string, type: string, data: unknown): void {
    for (const c of connections) if (c.workspaceID === workspaceID && c.userID === userID) c.send(type, data);
}

export function connect(connection: Connection): () => void {
    if ([...connections].filter(c => c.userID === connection.userID).length >= MAX_PER_USER) throw new HttpError(429, "workspaces:errors.tooManyTabs");
    connections.add(connection);
    publish(connection.workspaceID, "presence", online(connection.workspaceID));
    return () => {
        if (connections.delete(connection)) publish(connection.workspaceID, "presence", online(connection.workspaceID));
    };
}

export function disconnect(workspaceID: string, userID?: string): void {
    for (const c of [...connections]) {
        if (c.workspaceID !== workspaceID || (userID && c.userID !== userID)) continue;
        c.send("removed", {});
        connections.delete(c);
    }
    publish(workspaceID, "presence", online(workspaceID));
}
