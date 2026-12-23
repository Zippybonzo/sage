import * as React from "react";
import {SageWordmarkPrimaryContrasted} from "../../components/SageLogo";
import "../../style/FirstTimeSetup.css";
import { Box, AppBar, Toolbar, Container, IconButton, Tooltip } from "@mui/material";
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
                    minHeight: "100vh",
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
                            <SelectLangButtonAndDialog buttonColor="inherit" />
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

                <Container component="main" maxWidth="md" sx={{ py: 5 }}>
                    <FTSStepper />
                </Container>
            </Box>
        );
    }
}