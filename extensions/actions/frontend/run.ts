import * as React from "react";
import { Button } from "@mui/material";
import { api, contributionsTo, findService, i18n, SageUI, service, Subject } from "@sage/frontend";
import { currentWarning, isAfter, nextLevel, parseWarnings, UserWarning } from "../../../common/src/wiki/warnings";
import { WarningLevel } from "../enwiki/warnings";
import { ActionID, targetsUser } from "../shared";
import { delayTime, opensNext, watchlistFor } from "./preferences";

const here = (): string => service("workspaces").current.get().sageWorkspaceID;

function announce(action: ActionID, subject: Subject, options: Record<string, unknown>): void {
    for (const listener of contributionsTo("action.done")) {
        try {
            listener(action, subject, options);
        } catch (e) {
            console.error("An action listener failed", e);
        }
    }
}

interface Extra { workspaceID?: string, followUp?: boolean, slot?: string, quiet?: boolean, part?: [number, number] }

const newID = (): string => crypto.getRandomValues(new Uint32Array(3)).join("-");

const delayFor = (followUp?: boolean): number => followUp ? 0 : delayTime();

const TOO_SOON = 500;
let movedAt = -Infinity;

export const justMoved = (): boolean => Date.now() - movedAt < TOO_SOON;

function moveOn(subject: Subject): void {
    if (opensNext() && findService("feeds")?.next(subject)) movedAt = Date.now();
}

export function run(action: ActionID, subject: Subject, options: Record<string, unknown> = {}, { workspaceID = here(), followUp, slot, quiet, part }: Extra = {}): Promise<boolean> {
    const { wikiID, pageTitle, revisionID, user } = subject;
    const done = service("jobs").add({
        title: i18n.t(action === "warn" && options.level === "" ? "actions:jobs.notice" : `actions:jobs.${action}`, { page: pageTitle, user, target: targetsUser(action) ? user : pageTitle, level: options.level }),
        delay: delayFor(followUp),
        stage: i18n.t(`actions:stages.${action}`), slot, quiet, part,
        run: async report => {
            const progressID = newID();
            const stop = service("workspaces").on("progress", ({ id, step }) => { if (id === progressID) report(step); });
            try {
                const { simulated, note } = await api("actions").put<{ simulated: boolean, note?: string }>("run", {
                    workspaceID, action, wikiID, pageTitle, revisionID, user, progressID, options: { ...options, watchlist: watchlistFor(action) },
                });
                if (!simulated) announce(action, subject, options);
                return simulated ? i18n.t("actions:simulated") as string : note && i18n.t(note) as string;
            } finally {
                stop();
            }
        },
    });
    if (action === "rollback" || action === "undo") moveOn(subject);
    return done;
}

type Args = Parameters<typeof run>;

export async function runBoth(first: [Args[0], Args[1], Args[2]?], then: [Args[0], Args[1], Args[2]?] | null | false): Promise<void> {
    const [action, subject, options] = first;
    if (!then) {
        await run(action, subject, options);
        return;
    }
    const slot = newID();
    if (await run(action, subject, options, { slot, quiet: true, part: [0, 0.5] })) await run(then[0], then[1], then[2], { slot, followUp: true, part: [0.5, 1] });
}

export async function lastWarning(wikiID: string, user: string): Promise<UserWarning | null> {
    const { query } = await service("wikis").query(wikiID, {
        action: "query", prop: "revisions", rvprop: "content", rvslots: "main", titles: `User talk:${user}`, redirects: "1",
    });
    return currentWarning(parseWarnings(query.pages[0].revisions?.[0]?.slots?.main?.content ?? ""));
}

export type RevertKind = "rollback" | "undo" | null;

export interface WarningChoice { type: string, level: WarningLevel, details?: string, page?: string, about?: string }

const warning = new Map<string, Promise<unknown>>();

function inTurn<T>({ wikiID, user }: Subject, give: () => Promise<T>): Promise<T> {
    const key = `${wikiID}:${user}`;
    const mine = (warning.get(key) ?? Promise.resolve()).catch((): void => undefined).then(give);
    warning.set(key, mine);
    return mine;
}

async function editedAfter({ wikiID, revisionID }: Subject, last: UserWarning): Promise<boolean> {
    if (!revisionID) return false;
    const { query } = await service("wikis").query(wikiID, { action: "query", prop: "revisions", rvprop: "timestamp", revids: String(revisionID) });
    const timestamp = query.pages?.[0]?.revisions?.[0]?.timestamp;
    return Boolean(timestamp) && isAfter(new Date(timestamp), last);
}

export const warnAtNextLevel = (subject: Subject, report?: () => void, { workspaceID = here(), followUp, slot = newID(), part: [from, to] = [0, 1] }: Extra = {}): Promise<void> => inTurn(subject, async () => {
    let level: string | undefined;
    let reporting = false;
    const middle = from + (to - from) * 0.25;
    await service("jobs").add({
        title: i18n.t(followUp ? "actions:jobs.chooseWarning" : "actions:jobs.warnNext", { user: subject.user }),
        delay: delayFor(followUp),
        quiet: true, stage: i18n.t("actions:stages.warn"), slot, part: [from, middle],
        run: async step => {
            step("checking");
            const last = await lastWarning(subject.wikiID, subject.user);
            if (last?.level >= 4 && report) {
                reporting = followUp && await editedAfter(subject, last).catch(() => false);
                if (reporting) return undefined;
                SageUI.showSnackbar(i18n.t("actions:finalAlready", { user: subject.user }), {
                    variant: "warning", autoHideDuration: 12000,
                    action: React.createElement(Button, { color: "inherit", size: "small", onClick: report }, i18n.t("actions:confirm.report")),
                });
                return i18n.t("actions:finalAlready", { user: subject.user }) as string;
            }
            level = String(nextLevel(last));
        },
    });
    if (reporting) await run("report", subject, { kind: "final" }, { workspaceID, followUp: true, slot, part: [middle, to] });
    if (level) await run("warn", subject, { type: "vandalism", level }, { workspaceID, followUp: true, slot, part: [middle, to] });
});

export async function revertAndWarn(kind: RevertKind, subject: Subject, choice?: WarningChoice, report?: () => void): Promise<void> {
    const workspaceID = here();
    const slot = newID();
    if (kind && !await run(kind, subject, {}, { workspaceID, slot, quiet: true, part: [0, 0.5] })) return;
    const rest: Extra = { workspaceID, slot, followUp: Boolean(kind), part: kind ? [0.5, 1] : undefined };
    if (!choice) return warnAtNextLevel(subject, report, rest);
    const { type, level, details, page, about } = choice;
    await inTurn(subject, () => run("warn", { ...subject, pageTitle: page || undefined }, { type, level, details, about }, rest));
}
