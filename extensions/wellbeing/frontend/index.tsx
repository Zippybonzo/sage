import { ExtensionContext } from "@sage/frontend";
import { wellbeingGroup } from "./preferences";
import Reminders from "./Reminders";

export function activate(ctx: ExtensionContext): void {
    ctx.contribute("preferences", wellbeingGroup, 30);
    ctx.contribute("overlay", Reminders);
}
