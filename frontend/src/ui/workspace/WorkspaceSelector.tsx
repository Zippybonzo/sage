// This is where the user selects the workspace they'd like to use
import * as React from "react";
import { withTranslation } from "react-i18next";
import { Box, Container, Paper, Typography, Step, StepLabel, StepContent, Grid } from "@mui/material";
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
                    <Typography variant="h2">
                        {t("ui:workspaceSelector.title", { user: TeyoraUI.getUserRef()})}
                    </Typography>
                    {/* Has the main context */}
                    <Paper elevation={0} sx={{paddingTop: "1vh"}}>
                        <Container>
                            <Grid container spacing={2}>
                                <Grid item xs={8}>
                                    <Typography variant="h5" gutterBottom>
                                        {t("ui:workspaceSelector.description")}
                                    </Typography>
                                    <Typography variant="body1" gutterBottom>
                                        {JSON.stringify(Teyora.TY.CurrentUser)}
                                    </Typography>
                                    <Typography variant="body1" gutterBottom>
                                        {JSON.stringify(Teyora.TY.CurrentProfile)}
                                    </Typography>
                                </Grid>
                                <Grid item xs={4}>
                                    pretend there are tools here
                                </Grid>
                            </Grid>
                        </Container>
                    </Paper>
                </Container>
            </Box>
        );
    }
}

export default withTranslation()(WorkplaceSelector);