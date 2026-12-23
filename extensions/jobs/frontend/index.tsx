import { ExtensionContext } from "@sage/frontend";
import { queue } from "./queue";
import StatusBar from "./StatusBar";

export function activate(ctx: ExtensionContext): void {
    ctx.provide("jobs", queue);
    ctx.contribute("patrol.statusbar", StatusBar);
}
