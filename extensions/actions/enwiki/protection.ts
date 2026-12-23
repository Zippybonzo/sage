// English Wikipedia specifics for protection

export type ProtectionGroup = "full" | "template" | "extended" | "semi" | "pending" | "move" | "create";

export interface ProtectionPreset {
    id: string;
    group: ProtectionGroup;
    edit?: string;
    move?: string;
    create?: string;
    pending?: string;
    expiry?: string;
    tag?: string; // The template that shows readers the page is protected
    reason: string;
}

export const PROTECTION_PRESETS: ProtectionPreset[] = [
    { id: "protected", group: "full", edit: "sysop", move: "sysop", tag: "pp-protected", reason: "" },
    { id: "dispute", group: "full", edit: "sysop", move: "sysop", tag: "pp-dispute", reason: "[[WP:PP#Content disputes|Edit warring / content dispute]]" },
    { id: "vandalism", group: "full", edit: "sysop", move: "sysop", tag: "pp-vandalism", reason: "Persistent [[WP:Vandalism|vandalism]]" },
    { id: "usertalk", group: "full", edit: "sysop", move: "sysop", expiry: "infinite", tag: "pp-usertalk", reason: "[[WP:PP#Talk-page protection|Inappropriate use of user talk page while blocked]]" },
    { id: "template", group: "template", edit: "templateeditor", move: "templateeditor", expiry: "infinite", tag: "pp-template", reason: "[[WP:High-risk templates|Highly visible template]]" },
    { id: "30-500", group: "extended", edit: "extendedconfirmed", move: "extendedconfirmed", tag: "pp-extended", reason: "" },
    { id: "30-500-arb", group: "extended", edit: "extendedconfirmed", move: "extendedconfirmed", expiry: "infinite", tag: "pp-extended", reason: "[[WP:ARBECR|Arbitration enforcement]]" },
    { id: "30-500-vandalism", group: "extended", edit: "extendedconfirmed", move: "extendedconfirmed", tag: "pp-extended", reason: "Persistent [[WP:Vandalism|vandalism]] from (auto)confirmed accounts" },
    { id: "30-500-disruptive", group: "extended", edit: "extendedconfirmed", move: "extendedconfirmed", tag: "pp-extended", reason: "Persistent [[WP:Disruptive editing|disruptive editing]] from (auto)confirmed accounts" },
    { id: "30-500-blp", group: "extended", edit: "extendedconfirmed", move: "extendedconfirmed", tag: "pp-extended", reason: "Persistent violations of the [[WP:BLP|biographies of living persons policy]] from (auto)confirmed accounts" },
    { id: "30-500-sock", group: "extended", edit: "extendedconfirmed", move: "extendedconfirmed", tag: "pp-extended", reason: "Persistent [[WP:Sock puppetry|sock puppetry]]" },
    { id: "semi-protected", group: "semi", edit: "autoconfirmed", tag: "pp-protected", reason: "" },
    { id: "semi-vandalism", group: "semi", edit: "autoconfirmed", tag: "pp-vandalism", reason: "Persistent [[WP:Vandalism|vandalism]]" },
    { id: "semi-disruptive", group: "semi", edit: "autoconfirmed", tag: "pp-protected", reason: "Persistent [[WP:Disruptive editing|disruptive editing]]" },
    { id: "semi-unsourced", group: "semi", edit: "autoconfirmed", tag: "pp-protected", reason: "Persistent addition of [[WP:INTREF|unsourced or poorly sourced content]]" },
    { id: "semi-blp", group: "semi", edit: "autoconfirmed", tag: "pp-blp", reason: "Violations of the [[WP:BLP|biographies of living persons policy]]" },
    { id: "semi-sock", group: "semi", edit: "autoconfirmed", tag: "pp-sock", reason: "Persistent [[WP:Sock puppetry|sock puppetry]]" },
    { id: "semi-usertalk", group: "semi", edit: "autoconfirmed", expiry: "infinite", tag: "pp-usertalk", reason: "[[WP:PP#Talk-page protection|Inappropriate use of user talk page while blocked]]" },
    { id: "sock-noticeboard", group: "semi", edit: "autoconfirmed", expiry: "2 hours", tag: "pp-sock", reason: "Persistent [[WP:Sock puppetry|sock puppetry]]" },
    { id: "pc-protected", group: "pending", pending: "autoconfirmed", tag: "pp-pc", reason: "" },
    { id: "pc-vandalism", group: "pending", pending: "autoconfirmed", tag: "pp-pc", reason: "Persistent [[WP:Vandalism|vandalism]]" },
    { id: "pc-disruptive", group: "pending", pending: "autoconfirmed", tag: "pp-pc", reason: "Persistent [[WP:Disruptive editing|disruptive editing]]" },
    { id: "pc-unsourced", group: "pending", pending: "autoconfirmed", tag: "pp-pc", reason: "Persistent addition of [[WP:INTREF|unsourced or poorly sourced content]]" },
    { id: "pc-blp", group: "pending", pending: "autoconfirmed", tag: "pp-pc", reason: "Violations of the [[WP:BLP|biographies of living persons policy]]" },
    { id: "move", group: "move", move: "sysop", tag: "pp-move", reason: "" },
    { id: "move-dispute", group: "move", move: "sysop", tag: "pp-move-dispute", reason: "[[WP:MOVP|Move warring]]" },
    { id: "move-vandalism", group: "move", move: "sysop", tag: "pp-move-vandalism", reason: "[[WP:MOVP|Page-move vandalism]]" },
    { id: "move-indef", group: "move", move: "sysop", expiry: "infinite", tag: "pp-move-indef", reason: "[[WP:MOVP|Highly visible page]]" },
    { id: "create-offensive", group: "create", create: "sysop", reason: "[[WP:SALT|Offensive name]]" },
    { id: "create-salt", group: "create", create: "extendedconfirmed", reason: "[[WP:SALT|Repeatedly recreated]]" },
    { id: "create-blp", group: "create", create: "extendedconfirmed", reason: "[[WP:BLPDEL|Recently deleted BLP]]" },
];

export const PROTECTION_TAGS = [...new Set(PROTECTION_PRESETS.map(p => p.tag).filter(Boolean))];

export const PROTECTION_REQUESTS: Record<ProtectionGroup, string> = {
    semi: "semi-protection",
    extended: "extended confirmed protection",
    pending: "pending changes",
    full: "full protection",
    template: "template protection",
    move: "move protection",
    create: "create protection",
};

const EDITING: ProtectionGroup[] = ["semi", "extended", "pending", "full"];

export const PROTECTION_REASONS: Record<string, { text: string, for: ProtectionGroup[] }> = {
    vandalism: { text: "Persistent [[WP:VAND|vandalism]]", for: EDITING },
    disruptive: { text: "Persistent [[WP:DE|disruptive editing]]", for: EDITING },
    unsourced: { text: "Persistent addition of [[WP:INTREF|unsourced or poorly sourced content]]", for: EDITING },
    biography: { text: "[[WP:BLP|BLP policy]] violations", for: EDITING },
    sockpuppetry: { text: "Persistent [[WP:SOCK|sockpuppetry]]", for: EDITING },
    editWar: { text: "Content dispute/[[WP:EW|edit warring]]", for: ["full", "extended"] },
    arbitration: { text: "[[WP:30/500|Arbitration enforcement]]", for: ["extended"] },
    userTalk: { text: "Inappropriate use of user talk page while blocked", for: ["semi", "extended", "full"] },
    template: { text: "[[WP:HIGHRISK|High-risk template]]", for: ["template", "semi", "extended", "full"] },
    moveWar: { text: "Page title dispute/move warring", for: ["move"] },
    moveVandalism: { text: "Page-move vandalism", for: ["move"] },
    visible: { text: "Highly visible page", for: ["move"] },
    recreated: { text: "Repeatedly recreated", for: ["create"] },
    offensiveName: { text: "Offensive name", for: ["create"] },
    deletedBiography: { text: "Recently deleted [[WP:BLP|BLP]]", for: ["create"] },
};
