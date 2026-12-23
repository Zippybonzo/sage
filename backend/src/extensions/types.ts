// The API a backend extension is written against
import { AxiosInstance } from "axios";
import Logger from "bunyan";
import { ExtensionManifest, PermissionDeclaration } from "../../../common/src/extensions/manifest";
import SageDB from "../db/SageDB";
import { UserEntry } from "../db/schema";
import Permissions from "../helpers/Permissions";

export interface ExtensionRequest {
    db: SageDB;
    log: Logger;
    user: UserEntry;
    permissions: string[];
    can(permission: string): boolean;
    query: Record<string, string>;
    body: any;
    wikiClient(): AxiosInstance;
}

export type RouteHandler = (request: ExtensionRequest) => Promise<unknown>;

export type StreamHandler = (request: ExtensionRequest, send: (type: string, data: unknown) => void) => Promise<() => void>;

export type RouteMethod = "get" | "put" | "post" | "delete";

export interface ExtensionAdmin {
    list(): Promise<(ExtensionManifest & { enabled: boolean, wanted: boolean })[]>;
    enabledManifests(): ExtensionManifest[];
    setEnabled(id: string, enabled: boolean): Promise<void>;
    declaredPermissions: PermissionDeclaration[];
}

export interface KernelServices {
    permissions: Permissions;
    extensions: ExtensionAdmin;
}

export interface BackendContext {
    id: string;
    log: Logger;
    route(method: RouteMethod, path: string, permission: string, handler: RouteHandler): void;
    stream(path: string, permission: string, handler: StreamHandler): void;
    provide<T>(name: string, service: T): void;
    use<T>(name: string): T;
}

export interface BackendExtension {
    activate(ctx: BackendContext): void | Promise<void>;
}
