import i18n from "../i18n";
import { ExtensionManifest } from "../../../common/src/extensions/manifest";
import { contribute, provide, setActiveExtensions, withdraw } from "./registry";
import { FrontendExtension } from "./types";

interface Bundled { keys(): string[], (key: string): any }
declare const require: { context(directory: string, deep: boolean, filter: RegExp): Bundled };

const manifests = require.context("../../../extensions", true, /^\.\/[^/]+\/extension\.json$/);
const entries = require.context("../../../extensions", true, /^\.\/[^/]+\/frontend\/index\.tsx?$/);
const languages = require.context("../../../extensions", true, /^\.\/[^/]+\/lang\/(?!qqq)[^/]+\.json$/);

export async function loadExtensions(): Promise<string[]> {
    const response = await fetch("/api/info/extensions");
    if (!response.ok) throw new Error("Could not load the extension list");
    const enabled: string[] = await response.json();

    for (const key of languages.keys()) {
        const [, id, , file] = key.split("/");
        i18n.addResourceBundle(file.replace(".json", ""), id, languages(key), true, true);
    }

    const failed: string[] = [];
    const active: ExtensionManifest[] = [];
    for (const id of enabled) {
        const manifestKey = `./${id}/extension.json`;
        if (!manifests.keys().includes(manifestKey)) continue;
        const manifest: ExtensionManifest = manifests(manifestKey);
        const entry = entries.keys().find(k => k.startsWith(`./${id}/frontend/`));
        if (!entry) {
            active.push(manifest);
            continue;
        }

        try {
            if ((manifest.requires ?? []).some(dep => failed.includes(dep))) throw new Error("A dependency failed");
            (entries(entry) as FrontendExtension).activate({
                id,
                contribute: (point, value, order) => contribute(id, point, value, order),
                provide: (name, value) => provide(id, name, value),
            });
            active.push(manifest);
        } catch (error) {
            console.error(`Extension ${id} failed to activate`, error);
            withdraw(id);
            failed.push(id);
        }
    }
    setActiveExtensions(active);
    return failed;
}
