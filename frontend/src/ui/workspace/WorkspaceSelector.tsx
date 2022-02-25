// This is where the user selects the workspace they'd like to use
import * as React from "react";
import { withTranslation } from "react-i18next";
import { Box, Container, Paper, Typography, Step, StepLabel, StepContent, Grid, Alert, Stack, ButtonBase } from "@mui/material";
import TeyoraUI from "../TeyoraUI";
import { LocalisedButtons } from "../LocalisedButtons";
import Teyora, { ITYWindowProps } from "../../App";
import WorkspaceSelectorAppBar from "./WorkspaceSelectorAppBar";
import "../style/WorkspaceSelector.css";
import ProfileEditor from "../components/profile/ProfileEditor";
import { Add, Edit, Search } from "@mui/icons-material";


            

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
                        <Grid container spacing={1}>
                            <Grid item xs={8}>
                                <Typography variant="h2">
                                    {t("ui:workspaceSelector.title", { user: TeyoraUI.getUserRef()})}
                                </Typography>
                                <Typography variant="h5">
                                    {t("ui:workspaceSelector.description")}
                                </Typography>
                            </Grid>

                            {/* Right side "create new workspace" etc buttons */}
                            <Grid item xs={4}>
                                <Paper>
                                    <Container sx={{padding: 2}}>
                                        <Grid container spacing={1}>
                                            <Grid item xs={4}>
                                                <ButtonBase>
                                                    <Container>
                                                        <Add fontSize="large" />
                                                        <Typography variant="body2" sx={{ fontSize: "8pt" }}>
                                                            {t("ui:workspaceSelector.createNewWorkspace")}
                                                        </Typography>
                                                    </Container>
                                                </ButtonBase>
                                            </Grid>
                                            <Grid item xs={4}>
                                                <ButtonBase>
                                                    <Container>
                                                        <Edit fontSize="large" />
                                                        <Typography variant="body2" sx={{ fontSize: "8pt" }}>
                                                            {t("ui:workspaceSelector.editWorkspaces")}
                                                        </Typography>
                                                    </Container>
                                                </ButtonBase>
                                            </Grid>
                                            <Grid item xs={4}>
                                                <ButtonBase>
                                                    <Container>
                                                        <Search fontSize="large" />
                                                        <Typography variant="body2" sx={{ fontSize: "8pt" }}>
                                                            {t("ui:workspaceSelector.searchStoreWorkspaces")}
                                                        </Typography>
                                                    </Container>
                                                </ButtonBase>
                                            </Grid>
                                        </Grid>
                                    </Container>
                                </Paper>
                            </Grid>
                        </Grid>

                        {/* Not approved warning */}
                        {!Teyora.TY.CurrentUser.isApproved && (
                            <Alert severity="warning"> 
                                {t("ui:workspaceSelector.notApproved")}
                            </Alert>
                        )}

                        {/* Has the main content with workspaces - todo, on small screens have a list instead */}
                        <Grid spacing={4} container>
                            { // PLACEHOLDER
                                Array.from({length: 20})
                                    .map((_, index) => (
                                        <Grid item xs={4} key={index}>
                                            <Paper>
                                                <Box p={2}>
                                                    <Typography variant="h6">
                                                        {t("ui:workspaceSelector.workspace")}
                                                    </Typography>
                                                    <Typography variant="body1">
                                                        {t("ui:workspaceSelector.workspaceDescription")}
                                                    </Typography>
                                                </Box>
                                            </Paper>
                                        </Grid>
                                    ))
                            }
                        </Grid>
                    </Stack>
                </Container>
            </Box>
        );
    }
}

export default withTranslation()(WorkplaceSelector);