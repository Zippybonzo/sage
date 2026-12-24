import { hear, News, settle, Watch } from "../watch";
import { check } from "./check";

const URL = "https://stream.wikimedia.org/v2/stream/recentchange";
const LAG = 5 * 1000;
const RETRY = 30 * 1000;

export function listen(read: () => Watch[], write: (watches: Watch[]) => void, tell: (news: News) => void) {
    let stream: EventSource | null = null;
    let retry: ReturnType<typeof setTimeout>;
    let later: ReturnType<typeof setTimeout> | null = null;
    let stopped = false;
    const queued = new Map<string, Watch>();

    const waiting = () => read().filter(w => w.waiting.length > 0);

    const apply = (news: News[]) => {
        if (stopped || news.length === 0) return;
        const { watches, fresh } = settle(read(), news);
        if (fresh.length === 0) return;
        write(watches);
        fresh.forEach(tell);
        tidy();
    };

    const lookUp = async (watches: Watch[]) => apply(await check(watches));

    const soon = (watches: Watch[]) => {
        watches.forEach(w => queued.set(`${w.wikiID}:${w.kind}:${w.name}`, w));
        if (queued.size === 0) return;
        later ??= setTimeout(() => {
            later = null;
            const batch = [...queued.values()];
            queued.clear();
            lookUp(batch);
        }, LAG);
    };

    const close = () => {
        clearTimeout(retry);
        stream?.close();
        stream = null;
    };

    const open = () => {
        close();
        stream = new EventSource(URL);
        stream.onopen = () => { lookUp(waiting()); };
        stream.onmessage = event => {
            const watches = waiting();
            if (!watches.some(w => event.data.includes(`"${w.wikiID}"`))) return;
            const { news, look } = hear(watches, JSON.parse(event.data));
            apply(news);
            soon(look);
        };
        stream.onerror = () => {
            if (stream?.readyState === EventSource.CLOSED) retry = setTimeout(open, RETRY);
        };
    };

    function tidy() {
        if (waiting().length === 0) close();
    }

    return {
        tidy,
        sync() {
            if (waiting().length === 0) return close();
            if (!stream) return open();
            soon(waiting());
        },
        stop() {
            stopped = true;
            clearTimeout(later);
            close();
        },
    };
}
