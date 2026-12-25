import * as React from "react";
import { ThemeOptions } from "@mui/material/styles";
import type { PreferenceGroup } from "../ui/dialogs/preferences/Preference";
import type { FeedFilters } from "../../../extensions/feeds/filters";
import type { UserProfile } from "../../../common/src/objects/APIEntries";

export type { FeedFilters, UserProfile };

export interface TabSpec {
    title: string;
    subtitle?: string;
    icon?: React.ReactNode;
    render: () => React.ReactNode;
    subject?: Subject;
}

export interface Subject {
    wikiID: string;
    pageTitle?: string;
    revisionID?: number;
    user?: string;
    revertRisk?: number;
}

export interface PageAccess {
    exists: boolean;
    editable: boolean;
    isProtected: boolean;
    isCreation: boolean;
    latestUser: string | null;
    unpatrolled: boolean;
}

export interface FeedEdit {
    id: string;
    wikiId: string;
    revisionID: number;
    pageTitle: string;
    user: string;
    summary: string;
    minor?: boolean;
    bot?: boolean;
    isNewPage?: boolean;
    timestamp: Date;
    namespace?: number;
    diff: number;
    revertRisk?: number | null;
    userEditCount?: number | null;
    userRegistration?: string | null;
    userGroups?: string[] | null;
    note?: string;
    open?: () => TabSpec;
}

export interface FeedSource {
    id: string;
    label: () => string;
    notEdits?: boolean;
    recent?(wikis: string[], filters: FeedFilters, onFound: (edits: FeedEdit[]) => boolean): Promise<void>;
    subscribe(wikis: string[], onEdit: (edit: FeedEdit) => void, onError: (message: string) => void, onVisibility?: (change: VisibilityChange) => void): () => void;
}

export interface VisibilityChange { wikiID: string, revisionID?: number, pageTitle?: string, hidden: boolean }

export interface FeedEnricher {
    id: string;
    permission: string;
    provides: "risk" | "user";
    enrich(edit: FeedEdit): Promise<Partial<FeedEdit>>;
}

export interface FeedConfig {
    id: string;
    title: string;
    source: string;
    wikis: string[];
    filters: FeedFilters;
}

export interface WorkspaceIconSpec {
    type: "project" | "symbol";
    name: string;
    colour?: string;
}

export interface Workspace {
    sageWorkspaceID: string;
    workspaceOwner: string;
    workspaceName: string;
    workspaceDescription: string;
    workspaceParticipants: string[];
    workspaceLastActive: string;
    workspaceIsLocked: boolean;
    workspaceIsPublic: boolean;
    workspaceIsJoinable: boolean;
    role: "owner" | "manager" | "member";
    userSettings?: Record<string, unknown>;
    workspaceConfig: {
        blurb?: string;
        icon?: WorkspaceIconSpec;
        practice?: boolean;
        wikis?: string[];
        feeds?: FeedConfig[];
        disabledExtensions?: string[];
        [key: string]: unknown;
    };
}

export interface Member {
    userID: string;
    username: string;
    role: Workspace["role"];
    profile: UserProfile;
}

export interface SettingsSection {
    id: string;
    title: () => string;
    icon: React.ReactNode;
    personal?: boolean;
    Component: React.ComponentType;
}

export interface WorkspaceCheck {
    title: () => string;
    description: () => string;
    problem?: () => string;
    settings: string;
    required?: boolean;
    onlyWhenFailing?: boolean;
    passes(workspace: Workspace): boolean;
}

export interface PatrolAction {
    id: string;
    label: () => string;
    icon: React.ReactNode;
    hotkey?: string;
    hidden?: boolean;
    group?: string;
    possible?(rights: ReadonlySet<string>): boolean;
    visible(subject: Subject | undefined, rights: ReadonlySet<string> | null): boolean;
    run(subject: Subject | undefined, rights: ReadonlySet<string> | null): void;
    menu?(subject: Subject | undefined, rights: ReadonlySet<string> | null): { label: string, run: () => void }[];
}

export interface Guide {
    id: string;
    title: () => string;
    description: () => string;
    icon: React.ReactNode;
    steps: () => { title: string, text: string, settings?: string[] }[];
    action?: { label: () => string, run: () => Promise<void> | void };
}

export type JobStatus = "pending" | "running" | "done" | "failed" | "cancelled";

export type JobStep = "sending" | "checking" | "saving";

export interface Job {
    id: number;
    title: string;
    status: JobStatus;
    message?: string;
    created: Date;
    step?: JobStep;
    startsAt?: number;
    delay?: number;
    quiet?: boolean;
    slot?: string;
    stage?: string;
    part?: [number, number];
    hidden?: boolean;
    run: (report: (step: JobStep) => void) => Promise<string | void>;
}

export interface ContributionPoints {
    "window": { namespace: string, Component: React.ComponentType };
    "overlay": React.ComponentType;
    "header": React.ComponentType;
    "user.menu": { label: () => string, icon: React.ReactNode, permission: string, visible?: () => boolean, run: () => void };
    "preferences": () => PreferenceGroup | null;
    "theme": { id: string, label: () => string, variants: ThemeOptions[] };
    "workspace.settings": SettingsSection;
    "workspace.check": WorkspaceCheck;
    "guide": Guide;
    "home.action": { title: () => string, description: () => string, icon: React.ReactNode, visible?: () => boolean, run: () => void };
    "action.done": (action: string, subject: Subject, options: Record<string, unknown>) => void;
    "patrol.startTab": () => TabSpec;
    "patrol.panel": React.ComponentType;
    "patrol.statusbar": React.ComponentType;
    "patrol.action": PatrolAction;
    "patrol.sidebar": React.ComponentType<{ subject: Subject }>;
    "patrol.overlay": React.ComponentType;
    "feed.source": FeedSource;
    "feed.enricher": FeedEnricher;
}

export interface Store<T> {
    get(): T;
    set(value: T): void;
    useValue(): T;
}

export interface Services {
    workspaces: {
        current: Store<Workspace | null>;
        online: Store<string[]>;
        load(id: string): Promise<Workspace>;
        canManage(): boolean;
        setConfig(key: string, value: unknown): Promise<void>;
        setting<T>(key: string, fallback: T): T;
        useSetting<T>(key: string, fallback: T): T;
        setUserSetting(key: string, value: unknown): Promise<void>;
        on(type: string, handler: (data: any) => void): () => void;
        useMembers(): Member[];
    };
    profiles: { open(userID: string): void };
    jobs: {
        add(job: Pick<Job, "title" | "run" | "delay" | "quiet" | "slot" | "stage" | "part">): Promise<boolean>;
        track<T>(title: string, task: () => Promise<T>): Promise<T>;
    };
    patrol: {
        openTab(tab: TabSpec, options?: { slot?: string }): void;
        openSettings(section?: string): void;
        useHotkey(actionID: string): string;
    };
    wikis: {
        label(wikiID: string): string;
        url(wikiID: string, pageTitle: string, params?: Record<string, string>): string;
        query(wikiID: string, params: Record<string, string>): Promise<any>;
        useRights(wikiID: string | undefined): { rights: ReadonlySet<string> | null, error: string, retry(): void };
        useAllRights(): ReadonlySet<string> | null;
        usePageAccess(subject: Subject | undefined): void;
        pageAccess(subject: Subject): PageAccess | null;
        useNamespaces(wikis: string[]): Record<number, string>;
        chosen(): string[];
        main(): string | undefined;
        describe(wikis: string[]): string;
        prepare(wikiID: string): void;
        isBusy(): boolean;
    };
    search: { open(): void };
    feeds: { next(from: Subject): boolean };
    pageViewer: {
        open(wikiID: string, pageTitle: string, options?: { slot?: string }): void;
        openRevision(subject: Subject, options?: { slot?: string, view?: "diff" | "page" | "history" }): void;
        openUser(wikiID: string, user: string): void;
        prefetch(subjects: Subject[]): Promise<void>;
        isReady(subject: Subject): boolean;
        forget(wikiID: string, revisionIDs: number[]): void;
    };
}

export interface ExtensionContext {
    id: string;
    contribute<P extends keyof ContributionPoints>(point: P, value: ContributionPoints[P], order?: number): void;
    provide<S extends keyof Services>(name: S, service: Services[S]): void;
}

export interface FrontendExtension {
    activate(ctx: ExtensionContext): void;
}
