// This is where the user selects the workspace they'd like to use
import * as React from "react";
import { withTranslation } from "react-i18next";
import { Box, Container, Paper, Typography, Step, StepLabel, StepContent, Grid, Alert, Stack, ButtonBase, Avatar, List, ListItem, ListItemAvatar, ListItemText, ListItemButton, ListItemIcon } from "@mui/material";
import TeyoraUI from "../TeyoraUI";
import { LocalisedButtons } from "../LocalisedButtons";
import Teyora, { ITYWindowProps } from "../../App";
import WorkspaceSelectorAppBar from "./WorkspaceSelectorAppBar";
import "../style/WorkspaceSelector.css";
import { Add, Edit, Key, Search, Web } from "@mui/icons-material";


            

class WorkplaceSelector extends React.Component<ITYWindowProps> {
    render() {
        const { t } = this.props; // These are filled in by the withTranslation() decorator.
        return (
            <Box
                sx={{
                    margin: 0,
                    padding: 0,
                    bgcolor: "background.default",
                    color: "text.primary",
                }}
            >
                <WorkspaceSelectorAppBar />
                
                {/* Main content */}
                <Container maxWidth="lg" sx={{paddingTop: "2vh"}}>
                    <Stack spacing={1}>
                        {/* Top "welcome back" bar */}

                        <Typography variant="h2">
                            {t("ui:workspaceSelector.title", { user: TeyoraUI.getUserRef()})}
                        </Typography>
                        <Typography variant="h5">
                            {t("ui:workspaceSelector.description")}
                        </Typography>

                        {/* Not approved warning */}
                        {!Teyora.TY.CurrentUser.isApproved && (
                            <Alert severity="warning"> 
                                {t("ui:workspaceSelector.notApproved")}
                            </Alert>
                        )}

                        {/* Has the main content with workspaces - todo, on small screens have a list instead */}
                        <Grid spacing={2} container>
                            <Grid item xs={8}>
                                <Paper>
                                    <Box p={2}>
                                        <Typography variant="h6">
                                            {t("ui:workspaceSelector.myWorkspaces")}
                                        </Typography>
                                        
                                        {/* Workspace list */}
                                        <List sx={{ width: "100%" }}>
                                            <ListItem>
                                                <ListItemAvatar>
                                                    <Avatar>
                                                        <Web />
                                                    </Avatar>
                                                </ListItemAvatar>
                                                <ListItemText primary="Photos" secondary="Jan 9, 2014" />
                                            </ListItem>
                                            <ListItem>
                                                <ListItemAvatar>
                                                    <Avatar>
                                                        <Web />
                                                    </Avatar>
                                                </ListItemAvatar>
                                                <ListItemText primary="Work" secondary="Jan 7, 2014" />
                                            </ListItem>
                                            <ListItem>
                                                <ListItemAvatar>
                                                    <Avatar>
                                                        <Web />
                                                    </Avatar>
                                                </ListItemAvatar>
                                                <ListItemText primary="Vacation" secondary="July 20, 2014" />
                                            </ListItem>
                                        </List>
                                    </Box>
                                </Paper>
                            </Grid>

                            {/* Actions: Edit, create, join, etc. */}
                            <Grid item xs={4}>
                                <Paper>
                                    <Box p={2}>
                                        <Typography variant="h6">
                                            {t("ui:workspaceSelector.getWorkspaces")}
                                        </Typography>
                                        <List>
                                            <ListItem disablePadding>
                                                <ListItemButton>
                                                    <ListItemIcon>
                                                        <Add />
                                                    </ListItemIcon>
                                                    <ListItemText primary={t("ui:workspaceSelector.createNewWorkspace")} />
                                                </ListItemButton>
                                            </ListItem>
                                            <ListItem disablePadding>
                                                <ListItemButton>
                                                    <ListItemIcon>
                                                        <Search />
                                                    </ListItemIcon>
                                                    <ListItemText primary={t("ui:workspaceSelector.searchStoreWorkspaces")} />
                                                </ListItemButton>
                                            </ListItem>
                                            <ListItem disablePadding>
                                                <ListItemButton>
                                                    <ListItemIcon>
                                                        <Key />
                                                    </ListItemIcon>
                                                    <ListItemText primary={t("ui:workspaceSelector.joinPrivate")} />
                                                </ListItemButton>
                                            </ListItem>
                                        </List>
                                    </Box>
                                </Paper>
                            </Grid>
                        </Grid>
                    </Stack>
                </Container>
            </Box>
        );
    }
}

export default withTranslation()(WorkplaceSelector);