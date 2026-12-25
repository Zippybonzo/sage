import * as React from "react";
import { ExtensionContext, FeedEdit, FeedSource, i18n, service } from "@sage/frontend";
import { FilterAltOff } from "@mui/icons-material";
import { eachOf } from "../../../common/src/eachOf";
import AbuseHit from "./AbuseHit";

const ASK_UP_TO = 12;
const PARALLEL = 6;
const BUSIEST = ["enwiki", "commonswiki", "wikidatawiki", "eswiki", "frwiki", "dewiki", "ptwiki", "itwiki", "ruwiki", "jawiki", "zhwiki", "idwiki"];

const busiest = (wikis: string[]): string[] => wikis.length <= ASK_UP_TO ? wikis
    : [...BUSIEST.filter(id => wikis.includes(id)), ...wikis.filter(id => !BUSIEST.includes(id))].slice(0, ASK_UP_TO);

interface Hit { wikiID: string, log: number, filter: unknown, actions: string, title: string, namespace: number, user: string, summary: string, timestamp: Date }

const toEdit = ({ wikiID, log, filter, actions, title, namespace, user, summary, timestamp }: Hit): FeedEdit => ({
    id: `${wikiID}:abuse:${log}`,
    wikiId: wikiID,
    revisionID: 0,
    pageTitle: title,
    namespace, user, summary, timestamp,
    diff: 0,
    note: i18n.t("feed-abusefilter:note", { filter, result: actions || i18n.t("feed-abusefilter:logged") }),
    open: () => ({
        title,
        subtitle: i18n.t("feed-abusefilter:tab", { filter }),
        icon: <FilterAltOff fontSize="small" />,
        subject: { wikiID, pageTitle: title, user },
        render: () => <AbuseHit wikiID={wikiID} logID={log} filter={String(filter)} url={service("wikis").url(wikiID, `Special:AbuseLog/${log}`)} />,
    }),
});

async function recentOn(wikiID: string): Promise<FeedEdit[]> {
    const { query } = await service("wikis").query(wikiID, {
        action: "query", list: "abuselog", afllimit: "50", aflprop: "ids|user|title|result|timestamp|filter",
    });
    return query.abuselog.filter((h: any) => h.id && h.filter_id).map((h: any) => toEdit({
        wikiID, log: h.id, filter: h.filter_id, actions: h.result, title: h.title, namespace: h.ns, user: h.user, summary: "", timestamp: new Date(h.timestamp),
    }));
}

const source: FeedSource = {
    id: "abusefilter",
    label: () => i18n.t("feed-abusefilter:name"),
    notEdits: true,
    recent: (wikis, _, onFound) => eachOf(busiest(wikis), PARALLEL, recentOn, onFound),
    subscribe(wikis, onEdit, onError) {
        const wanted = new Set(wikis);
        const stream = new EventSource("https://stream.wikimedia.org/v2/stream/recentchange");
        stream.onmessage = event => {
            if (!event.data.includes("\"abusefilter\"")) return;
            const change = JSON.parse(event.data);
            if (change.log_type !== "abusefilter" || change.log_action !== "hit" || !wanted.has(change.wiki)) return;
            const { filter, actions, log } = change.log_params ?? {};
            if (!log) return;
            onEdit(toEdit({
                wikiID: change.wiki, log, filter, actions, title: change.title, namespace: change.namespace, user: change.user,
                summary: change.comment ?? "", timestamp: new Date(change.timestamp * 1000),
            }));
        };
        stream.onopen = () => onError("");
        stream.onerror = () => { if (stream.readyState === EventSource.CLOSED) onError(i18n.t("feed-abusefilter:disconnected")); };
        return () => stream.close();
    },
};

export function activate(ctx: ExtensionContext): void {
    ctx.contribute("feed.source", source);
}
