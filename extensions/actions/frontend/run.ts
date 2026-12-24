import * as React from "react";
import { Button } from "@mui/material";
import { api, contributionsTo, i18n, SageUI, service, Subject } from "@sage/frontend";
import { currentWarning, isAfter, nextLevel, parseWarnings, UserWarning } from "../../../common/src/wiki/warnings";
import { WarningLevel } from "../enwiki/warnings";
import { ActionID, targetsUser } from "../shared";
import { watchlistFor } from "./preferences";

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

export function run(action: ActionID, subject: Subject, options: Record<string, unknown> = {}, workspaceID = here()): Promise<boolean> {
    const { wikiID, pageTitle, revisionID, user } = subject;
    return service("jobs").add({
        title: i18n.t(action === "warn" && options.level === "" ? "actions:jobs.notice" : `actions:jobs.${action}`, { page: pageTitle, user, target: targetsUser(action) ? user : pageTitle, level: options.level }),
        run: async () => {
            const { simulated, note } = await api("actions").put<{ simulated: boolean, note?: string }>("run", {
                workspaceID, action, wikiID, pageTitle, revisionID, user, options: { ...options, watchlist: watchlistFor(action) },
            });
            if (!simulated) announce(action, subject, options);
            return simulated ? i18n.t("actions:simulated") as string : note && i18n.t(note) as string;
        },
    });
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

export const warnAtNextLevel = (subject: Subject, report?: () => void, workspaceID = here(), autoReport = false): Promise<void> => inTurn(subject, async () => {
    let level: string | undefined;
    let reporting = false;
    await service("jobs").add({
        title: i18n.t("actions:jobs.chooseWarning", { user: subject.user }),
        run: async () => {
            const last = await lastWarning(subject.wikiID, subject.user);
            if (last?.level >= 4 && report) {
                reporting = autoReport && await editedAfter(subject, last).catch(() => false);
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
    if (reporting) await run("report", subject, { kind: "final" }, workspaceID);
    if (level) await run("warn", subject, { type: "vandalism", level }, workspaceID);
});

export async function revertAndWarn(kind: RevertKind, subject: Subject, choice?: WarningChoice, report?: () => void): Promise<void> {
    const workspaceID = here();
    if (kind && !await run(kind, subject, {}, workspaceID)) return;
    if (!choice) return warnAtNextLevel(subject, report, workspaceID, true);
    const { type, level, details, page, about } = choice;
    await inTurn(subject, () => run("warn", { ...subject, pageTitle: page || undefined }, { type, level, details, about }, workspaceID));
}
