import * as React from "react";
import { createStore, i18n, service } from "@sage/frontend";

type Names = Record<string, { name: string, canonical?: string }>;

const DAY = "86400";
const SAMPLE = 10;
const VARIED = ["enwiki", "commonswiki", "wikidatawiki", "enwikisource", "enwiktionary"];

const found = createStore<Record<string, Names>>({});
const asked = new Set<string>();

function load(wikiID: string): void {
    if (asked.has(wikiID)) return;
    asked.add(wikiID);
    service("wikis").query(wikiID, { action: "query", meta: "siteinfo", siprop: "namespaces", maxage: DAY, smaxage: DAY })
        .then(({ query }) => found.set({ ...found.get(), [wikiID]: query.namespaces }))
        .catch(e => {
            asked.delete(wikiID);
            console.warn("Could not get namespaces", e);
        });
}

function sampleOf(wikis: string[]): string[] {
    if (wikis.length <= SAMPLE) return wikis;
    const varied = VARIED.filter(id => wikis.includes(id));
    return [...varied, ...wikis.filter(id => !varied.includes(id))].slice(0, SAMPLE);
}

export function useNamespaces(wikis: string[]): Record<number, string> {
    const all = found.useValue();
    const sample = sampleOf(wikis);
    const key = sample.join();
    React.useEffect(() => sample.forEach(load), [key]);

    return React.useMemo(() => {
        const names: Record<number, string> = {};
        for (const wiki of sample) for (const [id, ns] of Object.entries(all[wiki] ?? {})) {
            if (Number(id) < 0) continue;
            const known = names[Number(id)];
            names[Number(id)] = known === undefined || known === ns.name ? ns.name : ns.canonical ?? known;
        }
        if (Object.keys(names).length > 0) names[0] = i18n.t("wiki:mainspaceTitle");
        return names;
    }, [key, all]);
}
