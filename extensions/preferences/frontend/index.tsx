import { ExtensionContext } from "@sage/frontend";
import PreferenceDialog from "./PreferenceDialog";
import { appearanceGroup, generalGroup, profileGroup } from "./preferences";

export function activate(ctx: ExtensionContext): void {
    ctx.contribute("preferences", profileGroup, 10);
    ctx.contribute("preferences", appearanceGroup, 20);
    ctx.contribute("preferences", generalGroup, 100);
    ctx.contribute("overlay", PreferenceDialog);
}
