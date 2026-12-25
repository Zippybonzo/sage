import { createStore, Job, Services } from "@sage/frontend";

const PARALLEL = 4;
const KEEP = 200;

export const jobs = createStore<Job[]>([]);

let nextID = 1;
const waiting = new Map<number, (worked: boolean) => void>();
const delayed = new Map<number, ReturnType<typeof setTimeout>>();

const update = (id: number, changes: Partial<Job>) =>
    jobs.set(jobs.get().map(job => job.id === id ? { ...job, ...changes } : job));

function settle(id: number, worked: boolean): void {
    waiting.get(id)?.(worked);
    waiting.delete(id);
}

const find = (id: number) => jobs.get().find(job => job.id === id);

async function start(job: Job): Promise<void> {
    update(job.id, { status: "running", step: undefined, message: undefined });
    try {
        const message = await job.run(step => { if (find(job.id)?.status === "running") update(job.id, { step }); });
        update(job.id, { status: "done", message: message || undefined });
        settle(job.id, true);
    } catch (e) {
        update(job.id, { status: "failed", message: e.message });
        settle(job.id, false);
    }
    next();
}

function next(): void {
    const running = jobs.get().filter(j => j.status === "running").length;
    const pending = jobs.get().filter(j => j.status === "pending" && !j.startsAt).reverse();
    pending.slice(0, Math.max(0, PARALLEL - running)).forEach(start);
}

function startLater(id: number, delay: number): void {
    delayed.set(id, setTimeout(() => {
        delayed.delete(id);
        update(id, { startsAt: undefined });
        next();
    }, delay));
}

export type BackgroundJob = Omit<Job, "run">;
const KEEP_BACKGROUND = 100;
export const background = createStore<BackgroundJob[]>([]);
let fetches: BackgroundJob[] = [];
let showing: ReturnType<typeof setTimeout> | null = null;

const show = () => {
    showing ??= setTimeout(() => {
        showing = null;
        background.set(fetches);
    }, 250);
};

const change = (id: number, changes: Partial<BackgroundJob>) => {
    fetches = fetches.map(job => job.id === id ? { ...job, ...changes } : job);
    show();
};

export const queue: Services["jobs"] = {
    async track(title, task) {
        const id = nextID++;
        fetches = [{ id, title, status: "running", created: new Date() }, ...fetches.filter((j, i) => i < KEEP_BACKGROUND - 1 || j.status === "running")];
        show();
        try {
            const result = await task();
            change(id, { status: "done" });
            return result;
        } catch (e) {
            change(id, { status: "failed", message: e.message });
            throw e;
        }
    },
    add({ delay = 0, ...job }) {
        const id = nextID++;
        const old = jobs.get();
        const unfinished = (j: Job) => j.status === "pending" || j.status === "running";
        const later = delay > 0 && { startsAt: Date.now() + delay, delay };
        jobs.set([{ ...job, id, status: "pending", created: new Date(), ...later }, ...old.filter((j, i) => i < KEEP || unfinished(j))]);
        const result = new Promise<boolean>(resolve => waiting.set(id, resolve));
        if (later) startLater(id, delay);
        next();
        return result;
    },
};

export function retry(id: number): void {
    update(id, { status: "pending", step: undefined, message: undefined, hidden: false });
    next();
}

export function cancel(id: number): void {
    if (find(id)?.status !== "pending") return;
    clearTimeout(delayed.get(id));
    delayed.delete(id);
    update(id, { status: "cancelled", startsAt: undefined });
    settle(id, false);
}

export function hide(id: number): void {
    const { slot } = find(id) ?? {};
    jobs.set(jobs.get().map(job => job.id === id || (slot && job.slot === slot) ? { ...job, hidden: true } : job));
}

const newestDelayed = (): Job | undefined => jobs.get().find(j => j.status === "pending" && j.startsAt);

export const canCancel = (): boolean => newestDelayed() !== undefined;

export function cancelNewest(): void {
    const job = newestDelayed();
    if (job) cancel(job.id);
}

export const clearFinished = (): void => jobs.set(jobs.get().filter(j => j.status === "pending" || j.status === "running"));

export const isBusy = (): boolean => jobs.get().some(j => j.status === "pending" || j.status === "running");

export const clearBackground = (): void => {
    fetches = fetches.filter(j => j.status === "running");
    show();
};
