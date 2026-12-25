import { ExtensionManifest, workspaceExtensions } from "../../../common/src/extensions/manifest";
import { ContributionPoints, Services, Workspace } from "./types";

const WORKSPACE_POINTS: ReadonlySet<keyof ContributionPoints> = new Set([
    "overlay", "workspace.settings", "workspace.check", "home.action",
    "patrol.startTab", "patrol.panel", "patrol.statusbar", "patrol.action", "patrol.sidebar", "patrol.overlay", "feed.source", "feed.enricher",
] as const);

interface Contribution {
    key: string;
    extension: string;
    order: number;
    value: unknown;
}

const contributions = new Map<string, Contribution[]>();
const services = new Map<string, { extension: string, value: unknown }>();
let active: ExtensionManifest[] = [];

export const activeExtensions = (): ExtensionManifest[] => active;
export const setActiveExtensions = (manifests: ExtensionManifest[]): void => { active = manifests; };

const openWorkspace = (): Workspace | null => (services.get("workspaces")?.value as Services["workspaces"] | undefined)?.current.get() ?? null;

const known = new WeakMap<Workspace["workspaceConfig"], Set<string>>();

function isOnIn(workspace: Workspace | null, extension: string): boolean {
    const config = workspace?.workspaceConfig;
    if (!config?.disabledExtensions?.length || active.length === 0) return true;
    if (!known.has(config)) known.set(config, workspaceExtensions(active, config));
    return known.get(config).has(extension);
}

export function contribute<P extends keyof ContributionPoints>(
    extension: string, point: P, value: ContributionPoints[P], order = 100,
): void {
    const list = contributions.get(point) ?? [];
    list.push({ key: `${extension}:${list.length}`, extension, order, value });
    list.sort((a, b) => a.order - b.order);
    contributions.set(point, list);
}

export function keyedContributionsTo<P extends keyof ContributionPoints>(
    point: P, workspace = openWorkspace(),
): { key: string, value: ContributionPoints[P] }[] {
    const all = contributions.get(point) ?? [];
    return (WORKSPACE_POINTS.has(point) ? all.filter(c => isOnIn(workspace, c.extension)) : all) as { key: string, value: ContributionPoints[P] }[];
}

export function contributionsTo<P extends keyof ContributionPoints>(point: P, workspace?: Workspace): ContributionPoints[P][] {
    return keyedContributionsTo(point, workspace).map(c => c.value);
}

export function provide<S extends keyof Services>(extension: string, name: S, value: Services[S]): void {
    if (services.has(name)) throw new Error(`Service ${name} already provided`);
    services.set(name, { extension, value });
}

export function findService<S extends keyof Services>(name: S): Services[S] | undefined {
    const found = services.get(name);
    return found && isOnIn(openWorkspace(), found.extension) ? found.value as Services[S] : undefined;
}

export function service<S extends keyof Services>(name: S): Services[S] {
    const found = findService(name);
    if (!found) throw new Error(`Service ${name} is not available`);
    return found;
}

export function withdraw(extension: string): void {
    for (const [point, list] of contributions)
        contributions.set(point, list.filter(c => c.extension !== extension));
    for (const [name, entry] of services)
        if (entry.extension === extension) services.delete(name);
}
