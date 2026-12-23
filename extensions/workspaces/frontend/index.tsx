import * as React from "react";
import {
    api, createStore, ExtensionContext, i18n, LocalisedButtons, Member, navigate, preferences, SageUI, Workspace,
} from "@sage/frontend";
import { Extension, Group, Info, Warning } from "@mui/icons-material";
import WorkspaceSelector from "./WorkspaceSelector";
import InvitePage from "./InvitePage";
import ExtensionSettings from "./ExtensionSettings";
import GeneralSettings from "./GeneralSettings";
import MemberSettings from "./MemberSettings";
import LeaveSettings from "./LeaveSettings";
import ProfileDialog, { profileStore } from "./ProfileDialog";

export function activate(ctx: ExtensionContext): void {
    const workspaces = api("workspaces");
    const current = createStore<Workspace | null>(null);
    const online = createStore<string[]>([]);
    const members = createStore<Member[]>([]);
    const handlers = new Map<string, Set<(data: any) => void>>();
    let events: EventSource | null = null;

    const on = (type: string, handler: (data: any) => void) => {
        if (!handlers.has(type)) handlers.set(type, new Set());
        handlers.get(type).add(handler);
        return () => { handlers.get(type).delete(handler); };
    };

    const listen = (id: string) => {
        events?.close();
        events = new EventSource(`/api/ext/workspaces/events?workspaceID=${id}`);
        events.onmessage = message => {
            const { type, data } = JSON.parse(message.data);
            handlers.get(type)?.forEach(handler => handler(data));
        };
        events.onerror = () => {
            if (events.readyState === EventSource.CLOSED) setTimeout(() => listen(id), 10000);
        };
    };

    const fetchMembers = async () => {
        const id = current.get()?.sageWorkspaceID;
        if (id) members.set(await workspaces.get<Member[]>("members", { workspaceID: id }));
    };

    const fetchWorkspace = async (id: string) => {
        const { workspace } = await workspaces.get<{ workspace: Workspace }>("get", { workspaceID: id });
        current.set(workspace);
        await fetchMembers();
        return workspace;
    };

    on("presence", (ids: string[]) => {
        online.set(ids);
        if (ids.some(id => !members.get().some(m => m.userID === id))) fetchMembers().catch(console.error);
    });
    on("changed", () => fetchWorkspace(current.get().sageWorkspaceID).catch(console.error));
    on("removed", async () => {
        events?.close();
        await SageUI.showAlertBox(i18n.t("workspaces:removed.message"), i18n.t("workspaces:removed.title"), [LocalisedButtons().OK]);
        navigate("");
    });

    const setting = <T,>(key: string, fallback: T): T => {
        const workspace = current.get();
        return (workspace?.userSettings?.[key] ?? workspace?.workspaceConfig[key] ?? fallback) as T;
    };

    ctx.provide("workspaces", {
        current,
        online,
        async load(id) {
            const workspace = await fetchWorkspace(id);
            preferences().setPreference(`workspaceAccess/${id}`, new Date());
            preferences().commitPreferences().catch(console.error);
            listen(id);
            return workspace;
        },
        canManage: () => current.get()?.role !== "member",
        async setConfig(key, value) {
            const { workspaceConfig } = await workspaces.put<{ workspaceConfig: Workspace["workspaceConfig"] }>(
                "config", { workspaceID: current.get().sageWorkspaceID, key, value });
            current.set({ ...current.get(), workspaceConfig });
        },
        setting,
        useSetting(key, fallback) {
            current.useValue();
            return setting(key, fallback);
        },
        async setUserSetting(key, value) {
            const { userSettings } = await workspaces.put<{ userSettings: Record<string, unknown> }>(
                "usersetting", { workspaceID: current.get().sageWorkspaceID, key, value });
            current.set({ ...current.get(), userSettings });
        },
        on,
        useMembers: () => members.useValue(),
    });
    ctx.provide("profiles", { open: userID => profileStore.set(userID) });

    ctx.contribute("overlay", ProfileDialog);
    ctx.contribute("window", { namespace: "", Component: WorkspaceSelector });
    ctx.contribute("window", { namespace: "invite", Component: InvitePage });
    ctx.contribute("workspace.settings", { id: "general", title: () => i18n.t("workspaces:general.title"), icon: <Info />, Component: GeneralSettings }, 10);
    ctx.contribute("workspace.settings", { id: "members", title: () => i18n.t("workspaces:members.title"), icon: <Group />, personal: true, Component: MemberSettings }, 40);
    ctx.contribute("workspace.settings", { id: "extensions", title: () => i18n.t("workspaces:extensions.title"), icon: <Extension />, Component: ExtensionSettings }, 45);
    ctx.contribute("workspace.settings", { id: "leave", title: () => i18n.t("workspaces:leave.title"), icon: <Warning />, personal: true, Component: LeaveSettings }, 1000);
    ctx.contribute("workspace.check", {
        title: () => i18n.t("workspaces:checks.icon.title"),
        description: () => i18n.t("workspaces:checks.icon.description"),
        settings: "general",
        passes: w => Boolean(w.workspaceConfig.icon),
    }, 30);
    ctx.contribute("workspace.check", {
        title: () => i18n.t("workspaces:checks.invite.title"),
        description: () => i18n.t("workspaces:checks.invite.description"),
        settings: "members",
        passes: w => Boolean(w.workspaceConfig.practice) || w.workspaceParticipants.length > 1,
    }, 40);
}

