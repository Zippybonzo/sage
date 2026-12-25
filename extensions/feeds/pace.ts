const LOOK_AGAIN = 100;
const CROWDED = 10;
const NEAR_TOP = 5;
const KEEP_READY = 3;

export interface Pace { fastest: number, slowest: number }

export function releaseIn(waiting: number, sinceLast: number, { fastest, slowest }: Pace): number {
    const gap = Math.max(fastest, slowest - (slowest - fastest) * (waiting / CROWDED));
    return Math.max(0, gap - sinceLast);
}

export const lookAgainIn = (wait: number): number => wait > 0 ? Math.min(wait, LOOK_AGAIN) : LOOK_AGAIN;

type Check<T> = (item: T) => boolean;

export function toPreload<T>(items: T[], isReady: Check<T>): T[] {
    const near = items.slice(0, NEAR_TOP);
    const missing = near.filter(item => !isReady(item));
    return missing.slice(0, Math.max(0, KEEP_READY - (near.length - missing.length)));
}

export const pickNext = <T>(items: T[], isReady: Check<T>): T | undefined => items.slice(0, NEAR_TOP).find(isReady) ?? items[0];

export class Preloader<T> {
    private wanted: T[] = [];
    private timer: ReturnType<typeof setTimeout> | null = null;
    private last = -Infinity;
    private loading = false;

    constructor(private load: (items: T[]) => Promise<unknown>, private gap: number) {}

    want(items: T[]): void {
        this.wanted = items;
        this.plan();
    }

    stop(): void {
        clearTimeout(this.timer);
        this.timer = null;
        this.wanted = [];
    }

    private plan(): void {
        if (this.timer !== null || this.loading || this.wanted.length === 0) return;
        this.timer = setTimeout(() => this.start(), Math.max(0, this.last + this.gap - Date.now()));
    }

    private start(): void {
        const items = this.wanted;
        this.wanted = [];
        this.timer = null;
        this.last = Date.now();
        this.loading = true;
        const done = () => {
            this.loading = false;
            this.plan();
        };
        this.load(items).then(done, done);
    }
}
