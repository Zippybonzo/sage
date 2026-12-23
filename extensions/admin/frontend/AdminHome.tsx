import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Box, Button, Container, List, ListItemButton, ListItemIcon, ListItemText, Typography } from "@mui/material";
import { ArrowBack, Dashboard, Extension, Groups as GroupsIcon, History, HowToReg, Person, Workspaces } from "@mui/icons-material";
import { AppHeader, can, Contained, navigate, urlParams } from "@sage/frontend";
import Extensions from "./Extensions";
import Groups from "./Groups";
import Log from "./Log";
import Overview from "./Overview";
import Requests from "./Requests";
import Users from "./Users";
import WorkspaceList from "./WorkspaceList";

const PAGES = [
    { id: "overview", permission: "admin.access", icon: <Dashboard />, Component: Overview },
    { id: "requests", permission: "users.manage", icon: <HowToReg />, Component: Requests },
    { id: "users", permission: "users.view", icon: <Person />, Component: Users },
    { id: "workspaces", permission: "workspaces.manage", icon: <Workspaces />, Component: WorkspaceList },
    { id: "groups", permission: "admin.access", icon: <GroupsIcon />, Component: Groups },
    { id: "extensions", permission: "admin.access", icon: <Extension />, Component: Extensions },
    { id: "log", permission: "log.view", icon: <History />, Component: Log },
];

export default function AdminHome(): JSX.Element {
    const { t } = useTranslation();
    const pages = PAGES.filter(p => can(p.permission));

    const [at, setAt] = React.useState<{ page: string, filter?: string, visit: number }>({ page: pages.some(p => p.id === urlParams()[0]) ? urlParams()[0] : "overview", visit: 0 });
    const open = (page: string, filter?: string) => setAt({ page, filter, visit: at.visit + 1 });

    const page = pages.find(p => p.id === at.page);
    return <Box sx={{ minHeight: "100vh", bgcolor: "background.default", color: "text.primary" }}>
        <AppHeader />
        <Container maxWidth="lg" sx={{ py: 4 }}>
            {!page ? <Alert severity="error">{t("admin:noAccess")}</Alert> : <Box sx={{ display: "grid", gap: { xs: 2, md: 4 }, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "14rem 1fr" }, alignItems: "start" }}>
                <Box component="nav" aria-label={t("admin:title")} sx={{ position: { md: "sticky" }, top: "2rem", minWidth: 0 }}>
                    <Button startIcon={<ArrowBack />} onClick={() => navigate("")} sx={{ mb: 1 }}>{t("admin:leave")}</Button>
                    <List sx={{ display: { xs: "flex", md: "block" }, gap: 0.5, overflowX: "auto", mx: { xs: -2, md: 0 }, px: { xs: 2, md: 0 } }}>
                        {pages.map(p => <ListItemButton key={p.id} selected={p === page} aria-current={p === page ? "page" : undefined} onClick={() => open(p.id)}
                            sx={{ borderRadius: 99, mx: 0, mb: 0.5, flex: { xs: "none", md: "auto" } }}>
                            <ListItemIcon sx={{ minWidth: "2.75rem", color: "inherit" }}>{p.icon}</ListItemIcon>
                            <ListItemText primary={t(`admin:pages.${p.id}`)} primaryTypographyProps={{ noWrap: true }} />
                        </ListItemButton>)}
                    </List>
                </Box>
                <Box component="main" sx={{ minWidth: 0 }}>
                    <Typography variant="h3" component="h1" sx={{ mb: 3, fontSize: { xs: "2rem", md: "3rem" } }}>{t(`admin:pages.${page.id}`)}</Typography>
                    <Contained key={`${page.id}:${at.visit}`}><page.Component open={open} filter={at.filter} /></Contained>
                </Box>
            </Box>}
        </Container>
    </Box>;
}
