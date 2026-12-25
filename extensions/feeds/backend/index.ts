import { BackendContext, HttpError } from "@sage/backend";
import { cleanFilters } from "../filters";
import { EVERY_WIKI, isEvery } from "../../../common/src/wiki/scope";
import type { WorkspacesService } from "../../workspaces/backend";

const MAX_WIKIS = 2000;

const text = (value: unknown, max: number) => typeof value === "string" && value.length > 0 && value.length <= max;

export function activate(ctx: BackendContext): void {
    ctx.use<WorkspacesService>("workspaces").registerConfigKey("feeds", value => {
        if (!Array.isArray(value) || value.length > 10) throw new HttpError(400, "feeds:errors.workspace10Feeds");
        return value.map(feed => {
            if (!text(feed?.id, 32) || !text(feed.title, 50) || !text(feed.source, 64) ||
                !Array.isArray(feed.wikis) || feed.wikis.length > MAX_WIKIS || !feed.wikis.every((w: unknown) => text(w, 64)))
                throw new HttpError(400, "feeds:errors.invalidFeed");
            return { id: feed.id, title: feed.title, source: feed.source, wikis: isEvery(feed.wikis) ? [EVERY_WIKI] : feed.wikis, filters: cleanFilters(feed.filters) };
        });
    });
}
