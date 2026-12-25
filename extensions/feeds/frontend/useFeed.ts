import * as React from "react";
import { can, contributionsTo, FeedConfig, FeedEdit, FeedFilters, findService, preferences, VisibilityChange } from "@sage/frontend";
import { forget } from "./active";
import { lookAgainIn, releaseIn } from "../pace";
import { matchesBasics, matchesRisk, matchesUser, needsRisk, needsUser } from "../filters";

const MAX_EDITS = 50;
const MAX_WAITING = 200;
const MAX_REMEMBERED = 600;

const COMMIT_DELAY = 50;
const REDRAW = 300;
const MANY_WIKIS = 50;

const EMPTY = { edits: [] as FeedEdit[], waiting: 0, checked: 0, unscored: 0 };

const newestFirst = (a: FeedEdit, b: FeedEdit) => b.timestamp.getTime() - a.timestamp.getTime();

export default function useFeed(config: FeedConfig, filters: FeedFilters, held: boolean) {
    const [state, setState] = React.useState(EMPTY);
    const [error, setError] = React.useState("");
    const isHeld = React.useRef(held);
    isHeld.current = held;
    const engine = React.useRef<{ apply(filters: FeedFilters): void, release(): void } | null>(null);

    React.useEffect(() => {
        const source = contributionsTo("feed.source").find(s => s.id === config.source);
        if (!source) {
            setError(config.source);
            return;
        }
        const enrichers = contributionsTo("feed.enricher").filter(e => can(e.permission));
        const throttled = () => preferences().getPreference("performance/feedThrottling", "enabled", true) === "enabled";
        const pace = () => ({
            slowest: preferences().getPreference("performance/feedThrottlingDelayMax", 1000),
            fastest: preferences().getPreference("performance/feedThrottlingDelayMin", 300, true),
        });

        const many = config.wikis.length > MANY_WIKIS;
        const remembered = new Map<string, FeedEdit>();
        const hidden = new Set<string>();
        const lookups = new Map<string, Promise<unknown>>();
        const skipped = new Set<string>();
        let list: FeedEdit[] = [];
        let queue: FeedEdit[] = [];
        let wanted: FeedFilters;
        let round = 0;
        let total = 0;
        let stopped = false;
        let timeout: ReturnType<typeof setTimeout>;
        let commitTimeout: ReturnType<typeof setTimeout> | null = null;
        let drawn = "";
        let drawnAt = 0;
        let shownAt = 0;

        const commit = () => {
            commitTimeout ??= setTimeout(() => {
                commitTimeout = null;
                setState({ edits: [...list], waiting: queue.length, checked: list.length > 0 ? 0 : total, unscored: skipped.size });
            }, COMMIT_DELAY);
        };

        const enrich = (edit: FeedEdit, provides: "risk" | "user") => {
            const key = `${provides}:${edit.id}`;
            if (!lookups.has(key)) {
                lookups.set(key, Promise.all(enrichers.filter(e => e.provides === provides).map(e => e.enrich(edit)
                    .then(extra => {
                        Object.assign(edit, extra);
                        if (!stopped && provides === "risk" && list.includes(edit)) commit();
                    })
                    .catch(problem => {
                        lookups.delete(key);
                        console.debug(`Enricher ${e.id} failed`, problem);
                    }))));
                if (lookups.size > 1000) lookups.delete(lookups.keys().next().value);
            }
            return lookups.get(key);
        };

        const matches = async (edit: FeedEdit): Promise<boolean> => {
            const f = wanted;
            if (!matchesBasics(edit, f)) return false;
            if (needsUser(many ? { ...f, bots: true } : f)) await enrich(edit, "user");
            if (!matchesUser(edit, f)) return false;
            if (needsRisk(f)) {
                await enrich(edit, "risk");
                if (edit.revertRisk == null) skipped.add(edit.id);
            }
            return matchesRisk(edit, f);
        };

        const show = (edit: FeedEdit) => {
            if (hidden.has(edit.id) || list.some(e => e.id === edit.id)) return;
            list = [edit, ...list].sort(newestFirst).slice(0, MAX_EDITS);
            commit();
            // Scores are shown on every edit, but never waited for
            if (!source.notEdits) enrich(edit, "risk");
        };

        const remember = (edit: FeedEdit): boolean => {
            if (remembered.has(edit.id)) return false;
            remembered.set(edit.id, edit);
            if (remembered.size > MAX_REMEMBERED) remembered.delete(remembered.keys().next().value);
            return true;
        };

        const isTooOld = (edit: FeedEdit) => list.length >= MAX_EDITS && newestFirst(edit, list[list.length - 1]) > 0;

        const check = async (edit: FeedEdit, then: (edit: FeedEdit) => void) => {
            const started = round;
            const matched = await matches(edit);
            if (stopped || started !== round) return;
            if (matched && !hidden.has(edit.id)) then(edit);
            else if (list.includes(edit)) {
                list = list.filter(e => e !== edit);
                commit();
            }
        };

        const apply = (next: FeedFilters) => {
            if (!enrichers.some(e => e.provides === "risk")) next = { ...next, minRisk: null };
            wanted = next;
            const started = ++round;
            queue = [];
            skipped.clear();
            list = list.filter(e => matchesBasics(e, next) && matchesUser(e, next) && matchesRisk(e, next));
            commit();
            [...remembered.values()].filter(e => matchesBasics(e, next)).sort(newestFirst).slice(0, MAX_EDITS).forEach(e => check(e, show));
            source.recent?.(config.wikis, next, found => {
                if (stopped || started !== round) return false;
                found.sort(newestFirst).slice(0, MAX_EDITS).forEach(e => {
                    if (!remember(e)) return;
                    total++;
                    if (!isTooOld(e)) check(e, show);
                });
                return true;
            })
                .catch(problem => console.warn("Could not load earlier edits", problem));
        };

        const release = () => {
            queue.splice(0).forEach(show);
            commit();
        };

        const tick = () => {
            const now = Date.now();
            let wait = 0;
            if (!isHeld.current && queue.length > 0) {
                wait = throttled() ? releaseIn(queue.length, now - shownAt, pace()) : 0;
                if (wait === 0) {
                    if (throttled()) show(queue.shift());
                    else release();
                    shownAt = now;
                }
            }

            const next = `${queue.length}:${list.length > 0 ? 0 : total}:${skipped.size}`;
            if (next !== drawn && now - drawnAt >= REDRAW) {
                commit();
                drawn = next;
                drawnAt = now;
            }

            timeout = setTimeout(tick, lookAgainIn(wait));
        };

        const setHidden = ({ wikiID, revisionID, pageTitle, hidden: hide }: VisibilityChange) => {
            const ids = revisionID ? [`${wikiID}:${revisionID}`]
                : [...remembered.values()].filter(e => e.wikiId === wikiID && e.pageTitle === pageTitle).map(e => e.id);
            for (const id of ids) {
                if (hide) hidden.add(id);
                else if (hidden.delete(id) && remembered.has(id)) check(remembered.get(id), show);
            }
            while (hidden.size > 2000) hidden.delete(hidden.values().next().value);
            if (!hide || ids.length === 0) return;
            findService("pageViewer")?.forget(wikiID, ids.map(id => Number(id.split(":")[1])));
            list = list.filter(e => !hidden.has(e.id));
            queue = queue.filter(e => !hidden.has(e.id));
            forget(ids);
            commit();
        };

        apply(filters);
        engine.current = { apply, release };
        tick();
        const unsubscribe = source.subscribe(config.wikis, edit => {
            if (!remember(edit)) return;
            total++;
            check(edit, matched => {
                queue.push(matched);
                if (queue.length > MAX_WAITING) queue.shift();
            });
        }, setError, setHidden);

        return () => {
            stopped = true;
            engine.current = null;
            clearTimeout(timeout);
            clearTimeout(commitTimeout);
            unsubscribe();
        };
    }, []);

    const first = React.useRef(true);
    React.useEffect(() => {
        if (!first.current) engine.current?.apply(filters);
        first.current = false;
    }, [filters]);

    return { ...state, error, release: () => engine.current?.release() };
}
