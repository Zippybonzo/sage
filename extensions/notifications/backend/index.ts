import { BackendContext, HttpError, ExtensionRequest, WikiSupport } from "@sage/backend";
import { newestFirst, NotificationList, otherWikis, readNotifications } from "../shared";

const FIRST = "enwiki";
const MAX_WIKIS = 12;

const urlOf = (wikiID: string) => Object.prototype.hasOwnProperty.call(WikiSupport, wikiID) ? WikiSupport[wikiID].url : undefined;

export function activate(ctx: BackendContext): void {
    const ask = async (r: ExtensionRequest, wikiID: string) => {
        const params = new URLSearchParams({
            action: "query", meta: "notifications", notprop: "list|count", notformat: "model", notlimit: "25", notbundle: "1",
            notcrosswikisummary: wikiID === FIRST ? "1" : "", format: "json", formatversion: "2",
        });
        if (wikiID !== FIRST) params.delete("notcrosswikisummary");
        const { data } = await r.wikiClient().get(`${urlOf(wikiID)}/w/api.php?${params}`);
        return data;
    };

    ctx.route("get", "list", "notifications.use", async (r): Promise<NotificationList> => {
        const first = await ask(r, FIRST);
        if (first.error?.code === "permissiondenied") return { items: [], unread: 0, allowed: false, failed: [] };
        const found = first.query?.notifications;
        if (!found) throw new HttpError(502, "notifications:errors.notSent", { reason: first.error?.info ?? "" });

        const others = otherWikis(found.list).filter(id => id !== FIRST && urlOf(id)).slice(0, MAX_WIKIS);
        const failed: string[] = [];
        const lists = await Promise.all(others.map(async id => {
            try {
                const answer = (await ask(r, id)).query?.notifications;
                if (!answer) throw new Error("No answer");
                return readNotifications(id, answer.list);
            } catch {
                failed.push(id);
                return [];
            }
        }));
        const items = newestFirst([...readNotifications(FIRST, found.list), ...lists.flat()]);
        return { items, unread: items.filter(n => !n.isRead).length, allowed: true, failed };
    });

    ctx.route("put", "read", "notifications.use", async r => {
        const { wikiID, ids, isRead, all } = r.body;
        const url = typeof wikiID === "string" && urlOf(wikiID);
        if (!url) throw new HttpError(400, "notifications:errors.unknownWiki");
        if (all !== true && (!Array.isArray(ids) || !ids.length || ids.length > 50 || !ids.every(id => Number.isSafeInteger(id) && id > 0)))
            throw new HttpError(400, "notifications:errors.chooseWhichNotifications");

        const client = r.wikiClient();
        const { data: tokens } = await client.get(`${url}/w/api.php?action=query&meta=tokens&type=csrf&assert=user&format=json&formatversion=2`);
        if (tokens.error) throw new HttpError(502, "notifications:errors.refused", { reason: tokens.error.info ?? tokens.error.code });
        const body = new URLSearchParams({
            action: "echomarkread", ...(all === true ? { all: "1" } : { [isRead === false ? "unreadlist" : "list"]: ids.join("|") }),
            assert: "user", format: "json", formatversion: "2", token: tokens.query.tokens.csrftoken,
        }).toString();

        const { data } = await client.post(`${url}/w/api.php`, body, { headers: { "content-type": "application/x-www-form-urlencoded" } });
        if (data.error) throw new HttpError(502, "notifications:errors.refused", { reason: data.error.info ?? data.error.code });
    });
}
