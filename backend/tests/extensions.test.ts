import fs from "fs";
import path from "path";
import { ExtensionManifest, resolveExtensions, switchableExtensions, workspaceExtensions } from "../../common/src/extensions/manifest";
import { effectivePermissions, mayChangeAccess, PermissionSubject } from "../../common/src/permissions";

const root = path.resolve(__dirname, "../../extensions");
const manifests: ExtensionManifest[] = fs.readdirSync(root)
    .map(id => JSON.parse(fs.readFileSync(path.join(root, id, "extension.json"), "utf-8")));
const declared = manifests.flatMap(m => m.permissions ?? []);

const user = (changes: Partial<PermissionSubject> = {}): PermissionSubject => ({
    userID: "someone", isLocked: false, isSuspended: false, isApproved: false,
    isVerified: false, isAdmin: false, isOverlord: false, ...changes,
});

describe("extension resolution", () => {
    const m = (id: string, extra: Partial<ExtensionManifest> = {}): ExtensionManifest =>
        ({ id, version: "1", ...extra });

    it("puts dependencies first", () => {
        const ids = resolveExtensions([m("a", { requires: ["b"] }), m("b")], {}).map(x => x.id);
        expect(ids).toEqual(["b", "a"]);
    });

    it("turns off dependants of a disabled or missing extension", () => {
        const list = [m("a", { requires: ["b"] }), m("b"), m("c", { requires: ["nothing"] })];
        expect(resolveExtensions(list, { b: false })).toEqual([]);
    });

    it("never disables a required extension, and survives cycles", () => {
        expect(resolveExtensions([m("core", { required: true })], { core: false })).toHaveLength(1);
        expect(resolveExtensions([m("a", { requires: ["b"] }), m("b", { requires: ["a"] })], {})).toEqual([]);
    });

    it("enables everything that ships, with every dependency declared", () => {
        expect(resolveExtensions(manifests, {})).toHaveLength(manifests.length);
    });
});

describe("extensions in a workspace", () => {
    const m = (id: string, extra: Partial<ExtensionManifest> = {}): ExtensionManifest => ({ id, version: "1", ...extra });
    const offIn = (config: Record<string, unknown>, enabled = manifests) => {
        const on = workspaceExtensions(enabled, config);
        return enabled.map(e => e.id).filter(id => !on.has(id)).sort();
    };

    it("lets workspaces switch off feeds and chat, and nothing else that ships", () => {
        expect([...switchableExtensions(manifests)].sort())
            .toEqual(["chat", "feed-abusefilter", "feed-liftwing", "feed-recentchanges", "feeds"]);
    });

    it("keeps everything on until a workspace says otherwise", () => {
        for (const config of [{}, { disabledExtensions: null }, { disabledExtensions: "feeds" }]) expect(offIn(config)).toEqual([]);
    });

    it("switches off what needs an extension that is off", () => {
        expect(offIn({ disabledExtensions: ["feeds"] })).toEqual(["feed-abusefilter", "feed-liftwing", "feed-recentchanges", "feeds"]);
        expect(offIn({ disabledExtensions: ["feed-liftwing"] })).toEqual(["feed-liftwing"]);
    });

    it("ignores core and needed extensions", () => {
        expect(offIn({ disabledExtensions: ["patrol", "wiki", "actions", "page-viewer", "nothing"] })).toEqual([]);
    });

    it("never switches on what is off for everyone", () => {
        const enabled = resolveExtensions(manifests, { chat: false });
        expect(switchableExtensions(enabled).has("chat")).toBe(false);
        expect(workspaceExtensions(enabled, { disabledExtensions: [] }).has("chat")).toBe(false);
    });

    it("keeps on what a fixed extension needs, and what is off by default but switched on for everyone", () => {
        const list = [m("fixed", { requires: ["a"] }), m("a", { perWorkspace: true, requires: ["b"] }), m("b", { perWorkspace: true }),
            m("core", { required: true, perWorkspace: true }), m("extra", { perWorkspace: true, enabledByDefault: false })];
        expect([...switchableExtensions(list)]).toEqual(["extra"]);
        expect(offIn({ disabledExtensions: ["a", "b", "core"] }, list)).toEqual([]);
    });
});

describe("permissions", () => {
    const of = (u: PermissionSubject, groups: string[] = [], overrides = {}) =>
        effectivePermissions(u, groups, declared, overrides);

    it("gives the SuperOverlord everything", () => {
        expect(of(user({ userID: "SuperOverlord" }))).toEqual(["*"]);
    });

    it("keeps everything for the SuperOverlord, whatever their flags and groups say", () => {
        const overrides = Object.fromEntries(["user", "admin", "overlord"].map(g => [g, Object.fromEntries(declared.map(p => [p.id, false]))]));
        expect(of(user({ userID: "SuperOverlord", isLocked: true, isSuspended: true }), [], overrides)).toEqual(["*"]);
    });

    it("lets only those above someone change their access", () => {
        const superOverlord = user({ userID: "SuperOverlord", isAdmin: true, isOverlord: true });
        const overlord = user({ userID: "o1", isOverlord: true });
        const otherOverlord = user({ userID: "o2", isOverlord: true });
        const admin = user({ userID: "a1", isAdmin: true });
        const otherAdmin = user({ userID: "a2", isAdmin: true });
        for (const actor of [superOverlord, overlord, admin]) expect(mayChangeAccess(actor, superOverlord)).toBe(false);
        expect(mayChangeAccess(superOverlord, overlord)).toBe(true);
        expect(mayChangeAccess(overlord, otherOverlord)).toBe(false);
        expect(mayChangeAccess(admin, overlord)).toBe(false);
        expect(mayChangeAccess(overlord, admin)).toBe(true);
        expect(mayChangeAccess(admin, otherAdmin)).toBe(false);
        expect(mayChangeAccess(admin, user())).toBe(true);
    });

    it("gives locked and suspended users nothing", () => {
        expect(of(user({ isLocked: true, isAdmin: true }))).toEqual([]);
        expect(of(user({ isSuspended: true, isAdmin: true }))).toEqual([]);
    });

    it("keeps the old defaults", () => {
        expect(of(user())).not.toContain("workspaces.create");
        expect(of(user({ isApproved: true }))).toContain("workspaces.create");
        expect(of(user({ isAdmin: true }))).toContain("users.manage");
        expect(of(user({ isAdmin: true }))).not.toContain("groups.manage");
        expect(of(user({ isOverlord: true }))).toContain("groups.manage");
    });

    it("applies administrator changes and custom groups", () => {
        const overrides = { user: { "workspaces.use": false }, helpers: { "users.view": true } };
        expect(of(user(), [], overrides)).not.toContain("workspaces.use");
        expect(of(user(), ["helpers"], overrides)).toContain("users.view");
    });
});

// Extensions may only use the public API, their own files, other extensions' types and common/
describe("extension boundaries", () => {
    const files = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
        const full = path.join(dir, entry.name);
        return entry.isDirectory() ? files(full) : /\.tsx?$/.test(entry.name) ? [full] : [];
    });

    it("never import the kernel directly", () => {
        const offenders = files(root).filter(file =>
            [...fs.readFileSync(file, "utf-8").matchAll(/(?:from|import\()\s*"(\.[^"]+)"/g)].some(([, target]) => {
                const relative = path.relative(path.resolve(root, ".."), path.resolve(path.dirname(file), target));
                return relative.startsWith("frontend") || relative.startsWith("backend");
            }));
        expect(offenders).toEqual([]);
    });

    it("only value-import from their own folder", () => {
        const offenders = files(root).filter(file => {
            const own = path.join(root, path.relative(root, file).split(path.sep)[0]);
            return [...fs.readFileSync(file, "utf-8").matchAll(/^import (?!type )[^;]*?from "(\.[^"]+)"/gm)]
                .some(([, target]) => {
                    const resolved = path.resolve(path.dirname(file), target);
                    return resolved.startsWith(root) && !resolved.startsWith(own);
                });
        });
        expect(offenders).toEqual([]);
    });
});
