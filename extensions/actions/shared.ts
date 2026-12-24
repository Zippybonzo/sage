export interface WikiActionInfo {
    rights: string[];
    needs: ("pageTitle" | "revisionID" | "user")[];
    wikis?: string[];
}

const define = <T extends Record<string, WikiActionInfo>>(actions: T): T => actions;

export const ACTIONS = define({
    rollback: { rights: ["rollback"], needs: ["pageTitle", "revisionID", "user"] },
    undo: { rights: ["edit"], needs: ["pageTitle", "revisionID", "user"] },
    warn: { rights: ["edit"], needs: ["user"], wikis: ["enwiki"] },
    report: { rights: ["edit"], needs: ["user"], wikis: ["enwiki"] },
    reportUsername: { rights: ["edit"], needs: ["user"], wikis: ["enwiki"] },
    reportSockpuppets: { rights: ["edit"], needs: ["user"], wikis: ["enwiki"] },
    reportEditWar: { rights: ["edit"], needs: ["user", "pageTitle"], wikis: ["enwiki"] },
    editWarNotice: { rights: ["edit"], needs: ["user"], wikis: ["enwiki"] },
    requestProtection: { rights: ["edit"], needs: ["pageTitle"], wikis: ["enwiki"] },
    requestUnprotection: { rights: ["edit"], needs: ["pageTitle"], wikis: ["enwiki"] },
    thank: { rights: ["edit"], needs: ["revisionID", "user"] },
    patrol: { rights: ["patrol"], needs: ["revisionID"] },
    protect: { rights: ["protect"], needs: ["pageTitle"] },
    pendingChanges: { rights: ["stablesettings"], needs: ["pageTitle"], wikis: ["enwiki"] },
    protectionTag: { rights: ["protect"], needs: ["pageTitle"], wikis: ["enwiki"] },
    block: { rights: ["block"], needs: ["user"] },
    blockNotice: { rights: ["block"], needs: ["user"], wikis: ["enwiki"] },
    tagSpeedy: { rights: ["edit"], needs: ["pageTitle"], wikis: ["enwiki"] },
    tagProposed: { rights: ["edit"], needs: ["pageTitle"], wikis: ["enwiki"] },
    deletionNotice: { rights: ["edit"], needs: ["pageTitle", "user"], wikis: ["enwiki"] },
    delete: { rights: ["delete"], needs: ["pageTitle"] },
});

export type ActionID = keyof typeof ACTIONS;

export const targetsUser = (action: ActionID): boolean => [
    "warn", "report", "reportUsername", "reportSockpuppets", "reportEditWar", "editWarNotice", "block", "blockNotice", "deletionNotice",
].includes(action);

export const breaksTemplate = (text: string): boolean => /[{}|\r\n]/.test(text.replace(/\[\[[^[\]{}|\r\n]+\|[^[\]{}|\r\n]+\]\]/g, ""));

export const breaksEvidence = (text: string): boolean => {
    let rest = text, before: string;
    do {
        before = rest;
        rest = rest.replace(/<!--[\s\S]*?-->|\{\{[^{}]*\}\}|\[\[[^[\]{}]*\]\]/g, "");
    } while (rest !== before);
    return /[{}|]|<!--|\[\[|\]\]/.test(rest);
};

export const EXPIRIES = [
    "2 hours", "24 hours", "31 hours", "36 hours", "48 hours", "60 hours", "3 days", "1 week", "2 weeks", "1 month", "3 months", "6 months", "1 year", "2 years", "3 years", "infinite",
];

export const WATCH_CHOICES = ["preferences", "watch", "nochange"];

export const PROTECTION_LEVELS = ["", "autoconfirmed", "extendedconfirmed", "templateeditor", "sysop"];
