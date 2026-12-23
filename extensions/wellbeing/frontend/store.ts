import { can, createStore, currentUser, i18n, preferences } from "@sage/frontend";
import { MINUTE, NOTHING, Usage } from "../usage";

export const LENGTHS = ["2", "5", "10", "15"];
export const LIMITS = ["0", "1", "2", "3", "4", "6"];

export const intervals = () => can("preferences.advanced") ? ["never", "15", "30", "45", "60", "90"] : ["15", "30"];

const read = (id: string, fallback: string, allowed: string[]): string => {
    const value = preferences().getPreference(`wellbeing/${id}`, fallback);
    return allowed.includes(value) ? value : fallback;
};

export function settings() {
    const interval = read("breakInterval", preferences().getPreference("general/break_interval", "30"), intervals());
    return {
        interval: intervals().includes(interval) ? interval : "30",
        length: Number(read("breakLength", "5", LENGTHS)) * MINUTE,
        limit: Number(read("dailyLimit", "0", LIMITS)) * 60 * MINUTE,
        gentle: read("style", "dialog", ["dialog", "message"]) === "message",
        sound: preferences().getPreference("wellbeing/sound", false) === true,
    };
}
export const intervalOf = (id: string): number => id === "never" ? 0 : Number(id) * MINUTE;

export const usage = createStore<Usage>(NOTHING);
const key = () => `sageUsage:${currentUser().userID}`;

export function reload(): void {
    try {
        usage.set({ ...NOTHING, ...JSON.parse(localStorage.getItem(key()) ?? "{}") });
    } catch {
        usage.set(NOTHING);
    }
}

export function update(change: (usage: Usage) => Usage): void {
    reload();
    usage.set(change(usage.get()));
    localStorage.setItem(key(), JSON.stringify(usage.get()));
}

window.addEventListener("storage", e => { if (currentUser() && e.key === key()) reload(); });

export function duration(ms: number): string {
    const minutes = Math.floor(ms / MINUTE);
    if (minutes < 60) return i18n.t("wellbeing:minutes", { count: minutes });
    return i18n.t("wellbeing:hours", { hours: Math.floor(minutes / 60), minutes: minutes % 60 });
}
