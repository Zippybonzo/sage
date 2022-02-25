// This is where the user selects the workspace they'd like to use
import * as React from "react";
import { withTranslation } from "react-i18next";
import { Box, Container, Paper, Typography, Step, StepLabel, StepContent, Grid, Alert, Stack } from "@mui/material";
import TeyoraUI from "../TeyoraUI";
import { LocalisedButtons } from "../LocalisedButtons";
import Teyora, { ITYWindowProps } from "../../App";
import WorkspaceSelectorAppBar from "./WorkspaceSelectorAppBar";
import "../style/WorkspaceSelector.css";
import ProfileEditor from "../components/profile/ProfileEditor";


            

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
                        <Typography variant="h2">
                            {t("ui:workspaceSelector.title", { user: TeyoraUI.getUserRef()})}
                        </Typography>
                        <Typography variant="h5">
                            {t("ui:workspaceSelector.description")}
                        </Typography>
                        {!Teyora.TY.CurrentUser.isApproved && (
                            <Alert severity="warning"> 
                                {t("ui:workspaceSelector.notApproved")}
                            </Alert>
                        )}
                    </Stack>

                    {/* Has the main context */}
                    <Grid spacing={4} container>
                        <Grid item xs={4}>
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
                        <Grid item xs={4}>
                            <Paper>
                                <Box p={2}>
                                    <Typography variant="h6">
                                        {t("ui:workspaceSelector.profile")}
                                    </Typography>
                                    <Typography variant="body1">
                                        {t("ui:workspaceSelector.profileDescription")}
                                    </Typography>
                                </Box>
                            </Paper>
                        </Grid>
                    </Grid>
                </Container>
            </Box>
        );
    }
}

export default withTranslation()(WorkplaceSelector);