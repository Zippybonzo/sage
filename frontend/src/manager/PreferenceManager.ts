import Sage from "../App";
import { hasPermission } from "../../../common/src/permissions";
import { createStore } from "../kernel/store";

type Values = Record<string, any>;

const SAVE_DELAY = 500;

export default class PreferenceManager {
    // Private to stop people from setting the values directly which may cause bugs
    private values: Values = {};
    private unsaved: Values = {};
    private saving: Promise<void> = Promise.resolve();
    private saveTimeout: ReturnType<typeof setTimeout>;

    public changes = createStore(0); // Goes up with every change
    public status = createStore<"idle" | "saving" | "saved" | "failed">("idle");

    private async fetchValues(): Promise<Values> {
        const response = await fetch("/api/user/preferences");
        if (response.status !== 200) throw new Error("Failed to fetch preferences");
        return await response.json();
    }

    public async refreshPreferences(): Promise<void> {
        this.values = await this.fetchValues().catch(error => {
            console.error(error);
            return {};
        });
    }

    public getPreference(key: string, defaultValue: any, useDefaultIfUserNotApproved = false): any {
        if (useDefaultIfUserNotApproved && !hasPermission(Sage.SG.CurrentUser.permissions, "preferences.advanced"))
            return defaultValue;
        return this.unsaved[key] ?? this.values[key] ?? defaultValue;
    }

    // Applies at once. Call commitPreferences or saveSoon to keep it.
    public setPreference(key: string, value: any): void {
        this.unsaved = { ...this.unsaved, [key]: value };
        this.changes.set(this.changes.get() + 1);
    }

    public saveSoon(): void {
        this.status.set("saving");
        clearTimeout(this.saveTimeout);
        this.saveTimeout = setTimeout(() => this.commitPreferences().then(
            () => this.status.set(Object.keys(this.unsaved).length > 0 ? "saving" : "saved"),
            error => {
                console.error(error);
                this.status.set("failed");
            },
        ), SAVE_DELAY);
    }

    public commitPreferences(): Promise<void> {
        const save = async () => {
            const sent = this.unsaved;
            if (Object.keys(sent).length === 0) return;
            const next = { ...await this.fetchValues(), ...sent };
            const response = await fetch("/api/user/preferences", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(next),
            });
            if (response.status !== 200) throw new Error("Failed to save preferences");
            this.values = next;
            this.unsaved = Object.fromEntries(Object.entries(this.unsaved).filter(([key, value]) => sent[key] !== value));
        };
        this.saving = this.saving.catch(() => { /* Reported already */ }).then(save);
        return this.saving;
    }
}
