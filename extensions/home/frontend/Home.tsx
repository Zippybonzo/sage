import * as React from "react";
import { useTranslation } from "react-i18next";
import { Box, Chip, Container, List, ListItemAvatar, ListItemButton, ListItemText, Paper, Typography } from "@mui/material";
import { CheckCircle, RadioButtonUnchecked, Warning } from "@mui/icons-material";
import { contributionsTo, GuideList, ProfilePicture, SageUI, service, Shape, shapeFor, WorkspaceIcon } from "@sage/frontend";

export default function Home(): JSX.Element {
    const { t } = useTranslation();
    const { current, canManage, online: onlineStore, useMembers } = service("workspaces");
    const workspace = current.useValue();
    const online = onlineStore.useValue();
    const members = useMembers().filter(m => online.includes(m.userID));
    const checks = contributionsTo("workspace.check").filter(c => !c.onlyWhenFailing || !c.passes(workspace));
    const unfinished = canManage() && checks.some(c => !c.passes(workspace));

    return <Container sx={{ py: 3 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 3 }}>
            <WorkspaceIcon icon={workspace.workspaceConfig.icon} size={72} />
            <Box sx={{ minWidth: 0 }}>
                <Typography variant="overline">{t("home:greeting", { user: SageUI.getUserRef() })}</Typography>
                <Typography variant="h4" component="h1" sx={{ overflowWrap: "anywhere" }}>{workspace.workspaceName}</Typography>
                {workspace.workspaceConfig.blurb && <Typography>{workspace.workspaceConfig.blurb}</Typography>}
            </Box>
        </Box>
        {workspace.workspaceDescription && <Typography sx={{ mb: 3, whiteSpace: "pre-line" }}>{workspace.workspaceDescription}</Typography>}

        {unfinished && <Paper variant="outlined" sx={{ mb: 3 }}>
            <Typography variant="h6" sx={{ px: 2, pt: 1.5 }}>{t("home:setup")}</Typography>
            <List dense>
                {checks.map((c, i) => <ListItemButton key={i} onClick={() => service("patrol").openSettings(c.settings)}>
                    <ListItemAvatar>{c.passes(workspace) ? <CheckCircle color="success" /> : c.onlyWhenFailing ? <Warning color="warning" /> : <RadioButtonUnchecked />}</ListItemAvatar>
                    <ListItemText primary={c.title()} secondary={c.description()} />
                </ListItemButton>)}
            </List>
        </Paper>}

        {members.length > 1 && <Box sx={{ mb: 3 }}>
            <Typography variant="h6" gutterBottom>{t("home:online")}</Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                {members.map(m => {
                    const name = m.username.replace(/^[^:]+:/, "");
                    return <Chip key={m.userID} label={m.profile.nickname || name} onClick={() => service("profiles").open(m.userID)}
                        avatar={<span><ProfilePicture username={name} profilePicture={m.profile.profilePicture} size={24} /></span>} />;
                })}
            </Box>
        </Box>}

        <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: "repeat(auto-fit, minmax(20rem, 1fr))" }}>
            <Box>
                <Typography variant="h6">{t("home:quickOptionsTitle")}</Typography>
                <List>
                    {contributionsTo("home.action").filter(a => a.visible?.() ?? true).map((action, i) => <ListItemButton key={i} className="shape-hover" sx={{ gap: 2 }} onClick={action.run}>
                        <Shape shape={shapeFor(action.title())} hover="cookie12" size={48} tone="secondary">{action.icon}</Shape>
                        <ListItemText primary={action.title()} secondary={action.description()} />
                    </ListItemButton>)}
                </List>
            </Box>
            {contributionsTo("guide").length > 0 && <Box>
                <Typography variant="h6">{t("home:guides")}</Typography>
                <GuideList />
            </Box>}
        </Box>
    </Container>;
}
