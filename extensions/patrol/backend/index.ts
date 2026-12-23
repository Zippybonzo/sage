import { BackendContext, HttpError } from "@sage/backend";
import type { WorkspacesService } from "../../workspaces/backend";

export function activate(ctx: BackendContext): void {
    ctx.use<WorkspacesService>("workspaces").registerConfigKey("tabLayout", value => {
        if (value !== "horizontal" && value !== "vertical") throw new HttpError(400, "patrol:errors.unknownLayout");
        return value;
    });
}
