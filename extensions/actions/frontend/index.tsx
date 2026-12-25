import * as React from "react";
import { can, currentUser, ExtensionContext, i18n, PatrolAction, service, Subject } from "@sage/frontend";
import { Block, Delete, FactCheck, Favorite, Flag, Lock, NotificationImportant, Replay, SvgIconComponent, ThumbUp, Undo } from "@mui/icons-material";
import { isUnregistered } from "../../../common/src/wiki/users";
import { NAMESPACES } from "../enwiki/blocks";
import { ActionID, ACTIONS, WikiActionInfo } from "../shared";
import ActionDialog from "./ActionDialog";
import { DeletionMethod, DialogAction, dialogStore } from "./dialog";
import WarnDialog, { warnStore } from "./WarnDialog";
import { actionsGroup, watchlistGroup } from "./preferences";
import { justMoved, revertAndWarn, RevertKind, run, warnAtNextLevel } from "./run";

type Rights = ReadonlySet<string> | null;

const canEver = (action: ActionID, rights: ReadonlySet<string>): boolean => can("actions.use")
    && (can("actions.edit") || service("workspaces").current.get()?.workspaceConfig.practice === true)
    && ACTIONS[action].rights.some(r => rights.has(r));

const isSelf = (user: string) => currentUser().username.replace(/^[^:]+:/, "") === user;

const OTHER_SPACES = Object.values(NAMESPACES).filter(name => !["Article", "File"].includes(name)).map(name => `${name}:`);
const isProposable = (pageTitle: string) => !OTHER_SPACES.some(prefix => pageTitle.startsWith(prefix));

function fits(action: ActionID, subject: Subject): boolean {
    if (["warn", "report", "reportUsername", "reportSockpuppets", "reportEditWar", "thank", "block"].includes(action) && isSelf(subject.user)) return false;
    if (action === "tagProposed" && !isProposable(subject.pageTitle)) return false;
    const page = subject.pageTitle && service("wikis").pageAccess(subject);
    if (!page) return true;
    switch (action) {
        case "rollback": return page.editable && !page.isCreation && page.latestUser === subject.user;
        case "undo": return page.editable && !page.isCreation;
        case "patrol": return page.unpatrolled;
        case "delete": return page.exists;
        case "tagSpeedy": case "tagProposed": return page.exists && page.editable;
        case "requestUnprotection": return page.isProtected;
        default: return true;
    }
}

function allowed(action: ActionID, subject: Subject | undefined, rights: Rights): boolean {
    const info: WikiActionInfo = ACTIONS[action];
    if (!subject || !rights || !info.needs.every(n => subject[n])) return false;
    if (info.wikis && !info.wikis.includes(subject.wikiID)) return false;
    if (action === "reportUsername" && isUnregistered(subject.user)) return false;
    return canEver(action, rights) && fits(action, subject);
}

const DELETION: Record<DeletionMethod, ActionID> = { now: "delete", speedy: "tagSpeedy", prod: "tagProposed" };
const deletionMethods = (subject: Subject | undefined, rights: Rights) =>
    (Object.keys(DELETION) as DeletionMethod[]).filter(m => allowed(DELETION[m], subject, rights));

const revertKind = (subject: Subject | undefined, rights: Rights): RevertKind =>
    allowed("rollback", subject, rights) ? "rollback" : allowed("undo", subject, rights) ? "undo" : null;

const GROUPS: Record<string, string> = { warn: "user", report: "user", block: "user", protect: "page", delete: "page" };

const BEHIND: Record<string, ActionID[]> = {
    revert: ["rollback", "undo"], revertReason: ["rollback", "undo"],
    revertGoodFaith: ["rollback", "undo"], revertGoodFaithReason: ["rollback", "undo"], revertWarn: ["warn"], revertWarnChoose: ["warn"],
    protect: ["protect", "requestProtection"], delete: ["delete", "tagSpeedy"],
};

export function activate(ctx: ExtensionContext): void {
    type Extra = Pick<PatrolAction, "menu" | "hidden">;
    const add = (id: string, Icon: SvgIconComponent, hotkey: string, order: number,
        visible: (subject: Subject | undefined, rights: Rights) => boolean, act: (subject: Subject, rights: Rights) => void, extra: Extra = {}) =>
        ctx.contribute("patrol.action", { id: `wiki.${id}`, label: () => i18n.t(`actions:labels.${id}`), icon: <Icon />, hotkey, group: GROUPS[id] ?? "edit", visible,
            possible: rights => (BEHIND[id] ?? [id as ActionID]).some(a => canEver(a, rights)), run: (s, r) => { if (!id.startsWith("revert") || !justMoved()) act(s, r); }, ...extra }, order);
    const open = (action: DialogAction, subject: Subject) => dialogStore.set({ action, subject });
    const item = (key: string, run: () => void) => ({ label: i18n.t(`actions:${key}`) as string, run });
    const dialogItems = (actions: Exclude<DialogAction, "revert">[], subject: Subject, rights: Rights) =>
        actions.filter(action => allowed(action, subject, rights)).map(action => item(`menu.${action}`, () => open(action, subject)));

    const report = (s: Subject, r: Rights) => allowed("report", s, r) ? () => open("report", s) : undefined;
    const canRevert = (s: Subject | undefined, r: Rights) => revertKind(s, r) !== null;
    const canRevertWarn = (s: Subject | undefined, r: Rights) => canRevert(s, r) && allowed("warn", s, r);
    const revert = (s: Subject, r: Rights) => { run(revertKind(s, r), s); };
    const revertReason = (s: Subject, r: Rights) => dialogStore.set({ action: "revert", subject: s, revert: revertKind(s, r) });
    const canGoodFaith = (s: Subject | undefined, r: Rights) => canRevert(s, r) && s.wikiID === "enwiki";
    const goodFaith = (s: Subject, r: Rights) => { run(revertKind(s, r), s, { goodFaith: true }); };
    const goodFaithReason = (s: Subject, r: Rights) => dialogStore.set({ action: "revert", subject: s, revert: revertKind(s, r), goodFaith: true });
    const revertWarn = (s: Subject, r: Rights) => { revertAndWarn(revertKind(s, r), s, undefined, report(s, r)); };
    const chooseWarning = (s: Subject, r: Rights) => warnStore.set({ subject: s, revert: revertKind(s, r) });

    add("revert", Undo, "r", 10, canRevert, revert, { menu: (s, r) => [item("labels.revert", () => revert(s, r)), item("labels.revertReason", () => revertReason(s, r))] });
    add("revertReason", Undo, "shift+r", 11, canRevert, revertReason, { hidden: true });
    add("revertGoodFaith", ThumbUp, "g", 12, canGoodFaith, goodFaith, {
        menu: (s, r) => [item("labels.revertGoodFaith", () => goodFaith(s, r)), item("labels.revertReason", () => goodFaithReason(s, r))],
    });
    add("revertGoodFaithReason", ThumbUp, "shift+g", 13, canGoodFaith, goodFaithReason, { hidden: true });
    add("revertWarn", Replay, "q", 20, canRevertWarn, revertWarn, {
        menu: (s, r) => [item("menu.revertWarn", () => revertWarn(s, r)), item("menu.revertWarnChoose", () => chooseWarning(s, r))],
    });
    add("revertWarnChoose", Replay, "shift+q", 21, canRevertWarn, chooseWarning, { hidden: true });
    add("thank", Favorite, "t", 30, (s, r) => allowed("thank", s, r) && !isUnregistered(s.user), s => { run("thank", s); });
    add("patrol", FactCheck, "p", 40, (s, r) => allowed("patrol", s, r), s => { run("patrol", s); });
    add("warn", NotificationImportant, "w", 50, (s, r) => allowed("warn", s, r), (s, r) => { warnAtNextLevel(s, report(s, r)); }, {
        menu: (s, r) => [item("labels.warn", () => chooseWarning(s, r))],
    });
    add("report", Flag, "shift+a", 60, (s, r) => allowed("report", s, r), s => open("report", s), {
        menu: (s, r) => dialogItems(["report", "reportUsername", "reportEditWar", "reportSockpuppets"], s, r),
    });
    add("block", Block, "shift+b", 70, (s, r) => allowed("block", s, r), s => open("block", s));

    const PROTECTION = ["protect", "requestProtection", "requestUnprotection"] as const;
    add("protect", Lock, "shift+p", 80, (s, r) => PROTECTION.some(a => allowed(a, s, r)),
        (s, r) => open(PROTECTION.find(a => allowed(a, s, r)), s),
        { menu: (s, r) => dialogItems(allowed("protect", s, r) ? ["protect"] : [...PROTECTION], s, r) });
    const openDeletion = (s: Subject, r: Rights, first?: DeletionMethod) => {
        const methods = deletionMethods(s, r);
        dialogStore.set({ action: "delete", subject: s, methods: first ? [first, ...methods.filter(m => m !== first)] : methods });
    };
    add("delete", Delete, "shift+d", 90, (s, r) => deletionMethods(s, r).length > 0, (s, r) => openDeletion(s, r),
        { menu: (s, r) => deletionMethods(s, r).map(m => item(`menu.deletion.${m}`, () => openDeletion(s, r, m))) });

    ctx.contribute("preferences", actionsGroup, 32);
    ctx.contribute("preferences", watchlistGroup, 33);
    ctx.contribute("overlay", ActionDialog);
    ctx.contribute("overlay", WarnDialog);
}
