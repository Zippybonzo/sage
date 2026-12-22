import * as React from "react";
import {SageWordmarkPrimaryContrasted} from "../../components/SageLogo";
import "../../style/FirstTimeSetup.css";
import { withTranslation } from "react-i18next";
import { Box, AppBar, Toolbar, Container, Grid, Paper, IconButton, Tooltip } from "@mui/material";
import SelectLangButtonAndDialog from "../../dialogs/SelectLangButtonAndDialog";
import SageUI from "../../SageUI";
import { LocalisedButtons } from "../../LocalisedButtons";
import FTSStepper from "./FTSStepper";
import { Logout } from "@mui/icons-material";


/**
 * The FirstTimeSetup is a Sage's landing page after a user, featuring a FirstTimeSetup button that leads to a verification page,
 * which is used to request access from a Wikipedia user to use their account for sage's tools.
 **/

export default class FirstTimeSetup extends React.Component {

    /**
     * Renders the page.
     **/
    render() : JSX.Element {
        const lB = LocalisedButtons();

        return (
            <Box
                className={"sage-FirstTimeSetup"}
                sx={{
                    margin: 0,
                    padding: 0,
                    bgcolor: "background.default",
                    color: "text.primary",
                }}
            >
                <AppBar position="static" className={"sage-FirstTimeSetup-header"} color="primary" enableColorOnDark={true}>
                    <Toolbar
                        disableGutters={true}
                        className={"sage-FirstTimeSetup-header-toolbar"}
                        color="primary">
                        <div className={"sage-FirstTimeSetup-header-left"}>
                            <SageWordmarkPrimaryContrasted />
                        </div>
                        <div className={"sage-FirstTimeSetup-header-right"}>
                            <SelectLangButtonAndDialog />
                            {/* Logout button */}
                            <Tooltip title={lB.LOGOUT}>
                                <IconButton
                                    onClick={()=>SageUI.confirmLogout()}
                                    color="inherit"
                                >
                                    <Logout />
                                </IconButton>
                            </Tooltip>
                        </div>
                    </Toolbar>
                </AppBar>

                <Container className={"sage-FirstTimeSetup-container"} maxWidth="lg">


                    {/* Main content */}
                    <Grid
                        container
                        spacing={0}
                        direction="column"
                        justifyContent="center"
                        style={{ minHeight:"90vh" }}
                        sx={{
                            bgcolor: "background.default",
                            color: "text.primary",
                        }}
                    >

                        {/* Main content */}
                        <Grid item xs={10}>
                            <Paper elevation={3}>
                                <Box paddingTop={2} paddingBottom={2} sx={{
                                    overflowY: "auto"
                                }}>
                                    <Container maxWidth="lg">
                                        <FTSStepper />
                                    </Container>
                                </Box>
                            </Paper>
                        </Grid>
   
                    </Grid> 
                </Container>
            </Box>
        );
    }
}