import * as React from "react";
import { Badge, IconButton, Tooltip } from "@mui/material";
import { AdminPanelSettings, HowToReg } from "@mui/icons-material";
import { can, currentUser, ExtensionContext, i18n, LocalisedButtons, navigate, PreferenceGroup, PreferenceType, SageUI } from "@sage/frontend";
import AdminHome from "./AdminHome";
import Approval, { ApprovalNews } from "./Approval";
import type { Page } from "./parts";
import { admin } from "./useAdmin";

async function openAdmin(page?: string): Promise<void> {
    const lB = LocalisedButtons();
    const answer = await SageUI.showAlertBox(i18n.t("admin:accessWarning.text"), i18n.t("admin:accessWarning.title"), [lB.CANCEL, lB.OK]);
    if (answer === lB.OK) navigate("admin", ...(page ? [page] : []));
}

function RequestBell(): JSX.Element | null {
    const [waiting, setWaiting] = React.useState(0);
    const allowed = can("users.manage") && can("admin.access") && !window.location.hash.startsWith("#/admin");
    React.useEffect(() => {
        if (allowed) admin.get<Page<unknown>>("requests").then(found => setWaiting(found.total), console.error);
    }, []);
    if (waiting === 0) return null;
    const label = i18n.t("admin:requests.waiting", { count: waiting }) as string;
    return <Tooltip title={label}><IconButton color="inherit" aria-label={label} onClick={() => openAdmin("requests")}>
        <Badge badgeContent={waiting} color="error" max={99}><HowToReg /></Badge>
    </IconButton></Tooltip>;
}

function approvalGroup(): PreferenceGroup | null {
    if (!can("approval.request")) return null;
    return {
        groupId: "profile", name: i18n.t("preferences:profile.name"),
        preferences: [{ id: "approval", name: "", type: PreferenceType.CUSTOM, bare: true, render: () => <Approval /> }],
    };
}

export function activate(ctx: ExtensionContext): void {
    ctx.contribute("window", { namespace: "admin", Component: AdminHome });
    ctx.contribute("header", RequestBell);
    ctx.contribute("overlay", ApprovalNews);
    ctx.contribute("preferences", approvalGroup, 11);
    ctx.contribute("user.menu", {
        label: () => i18n.t("admin:approval.ask"), icon: <HowToReg />, permission: "approval.request",
        visible: () => { const user = currentUser(); return !user.isApproved && !user.isAdmin && !user.isOverlord; },
        run: () => SageUI.openPreferences("profile"),
    });
    ctx.contribute("user.menu", {
        label: () => i18n.t("admin:openAdminPanel"),
        icon: <AdminPanelSettings />,
        permission: "admin.access",
        run: () => { openAdmin(); },
    });
}
