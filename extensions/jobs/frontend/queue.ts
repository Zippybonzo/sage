import { createStore, i18n, Job, SageUI, Services } from "@sage/frontend";

const PARALLEL = 2;
const KEEP = 200;

export const jobs = createStore<Job[]>([]);

let nextID = 1;
const waiting = new Map<number, (worked: boolean) => void>();

const update = (id: number, changes: Partial<Job>) =>
    jobs.set(jobs.get().map(job => job.id === id ? { ...job, ...changes } : job));

function settle(id: number, worked: boolean): void {
    waiting.get(id)?.(worked);
    waiting.delete(id);
}

async function start(job: Job): Promise<void> {
    update(job.id, { status: "running", message: undefined });
    try {
        const message = await job.run();
        update(job.id, { status: "done", message: message || undefined });
        settle(job.id, true);
    } catch (e) {
        update(job.id, { status: "failed", message: e.message });
        SageUI.showSnackbar(i18n.t("jobs:failedMessage", { title: job.title, error: e.message }), { variant: "error" });
        settle(job.id, false);
    }
    next();
}

function next(): void {
    const running = jobs.get().filter(j => j.status === "running").length;
    const pending = jobs.get().filter(j => j.status === "pending").reverse();
    pending.slice(0, Math.max(0, PARALLEL - running)).forEach(start);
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
    add({ title, run }) {
        const id = nextID++;
        const old = jobs.get();
        const unfinished = (j: Job) => j.status === "pending" || j.status === "running";
        jobs.set([{ id, title, run, status: "pending", created: new Date() }, ...old.filter((j, i) => i < KEEP || unfinished(j))]);
        const result = new Promise<boolean>(resolve => waiting.set(id, resolve));
        next();
        return result;
    },
};

export function retry(id: number): void {
    update(id, { status: "pending", message: undefined });
    next();
}

export function cancel(id: number): void {
    if (jobs.get().find(j => j.id === id)?.status !== "pending") return;
    update(id, { status: "cancelled" });
    settle(id, false);
}

export const clearFinished = (): void => jobs.set(jobs.get().filter(j => j.status === "pending" || j.status === "running"));

export const isBusy = (): boolean => jobs.get().some(j => j.status === "pending" || j.status === "running");

export const clearBackground = (): void => {
    fetches = fetches.filter(j => j.status === "running");
    show();
};
