export interface PermissionDeclaration {
    id: string;
    groups: string[];
}

export interface ExtensionManifest {
    id: string;
    version: string;
    required?: boolean;
    enabledByDefault?: boolean;
    perWorkspace?: boolean;
    requires?: string[];
    permissions?: PermissionDeclaration[];
}

export function resolveExtensions(
    manifests: ExtensionManifest[],
    overrides: Record<string, boolean>,
): ExtensionManifest[] {
    const byID = new Map(manifests.map(m => [m.id, m]));
    const state = new Map<string, boolean>();
    const ordered: ExtensionManifest[] = [];

    const visit = (id: string, seen: string[]): boolean => {
        if (state.has(id)) return state.get(id);
        const manifest = byID.get(id);
        if (!manifest || seen.includes(id)) return false;

        const wanted = manifest.required || (overrides[id] ?? manifest.enabledByDefault ?? true);
        const on = wanted && (manifest.requires ?? []).every(dep => visit(dep, [...seen, id]));

        state.set(id, on);
        if (on) ordered.push(manifest);
        return on;
    };

    [...byID.keys()].sort().forEach(id => visit(id, []));
    return ordered;
}

export const DISABLED_EXTENSIONS = "disabledExtensions";

export function switchableExtensions(enabled: ExtensionManifest[]): Set<string> {
    const byID = new Map(enabled.map(m => [m.id, m]));
    const fixed = new Set<string>();
    const fix = (manifest?: ExtensionManifest) => {
        if (!manifest || fixed.has(manifest.id)) return;
        fixed.add(manifest.id);
        manifest.requires?.forEach(id => fix(byID.get(id)));
    };
    enabled.filter(m => m.required || !m.perWorkspace).forEach(fix);
    return new Set(enabled.map(m => m.id).filter(id => !fixed.has(id)));
}

export function workspaceExtensions(enabled: ExtensionManifest[], config: Record<string, unknown>): Set<string> {
    const saved = config[DISABLED_EXTENSIONS];
    const off = Array.isArray(saved) ? saved : [];
    const switchable = switchableExtensions(enabled);
    const wanted = Object.fromEntries(enabled.map(m => [m.id, !(switchable.has(m.id) && off.includes(m.id))]));
    return new Set(resolveExtensions(enabled, wanted).map(m => m.id));
}
