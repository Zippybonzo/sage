import * as React from "react";
import {TYWordmarkPrimaryContrasted} from "../../components/TYLogo";
import {ITYWindowProps} from "../../../App";
import Button from "@mui/material/Button";
import "../../style/FirstTimeSetup.css";
import { withTranslation } from "react-i18next";
import { Box, AppBar, Toolbar, Typography, Container, Grid, Card, CardActions, CardContent, Paper } from "@mui/material";
import Alert from "@mui/material/Alert";
import SelectLangButtonAndDialog from "../../dialogs/SelectLangButtonAndDialog";
import TeyoraUI from "../../TeyoraUI";
import Teyora from "../../../App";
import { LocalisedButtons } from "../../LocalisedButtons";
import FTSStepper from "./FTSStepper";


/**
 * The FirstTimeSetup is a Teyora's landing page, featuring a FirstTimeSetup button that leads to an OAuth verification page,
 * which is used to request access from a Wikipedia user to use their account for Teyora's tools.
 **/

export interface FirstTimeSetupProps extends ITYWindowProps {
    isElegible?: boolean; // If the user is elegible to use Teyora
    notElegibleReason?: string; // If the user is not elegible, this is the reason why (i18n key)

}

class FirstTimeSetup extends React.Component<FirstTimeSetupProps> {

    /**
     * Renders the page.
     **/
    render() : JSX.Element {
        const { t, i18n } = this.props; // These are filled in by the withTranslation() decorator.
        const lB = LocalisedButtons();

        return (
            <Box
                className={"TY-FirstTimeSetup"}
                sx={{
                    bgcolor: "background.default",
                    color: "text.primary",
                    height: "100vh",
                    margin: 0,
                    padding: 0
                }}
            >
                <AppBar position="static" className={"TY-FirstTimeSetup-header"} color="primary" enableColorOnDark={true}>
                    <Toolbar
                        disableGutters={true}
                        className={"TY-FirstTimeSetup-header-toolbar"}
                        color="primary">
                        <div className={"TY-FirstTimeSetup-header-left"}>
                            <TYWordmarkPrimaryContrasted />
                        </div>
                        <div className={"TY-FirstTimeSetup-header-right"}>
                            <SelectLangButtonAndDialog />
                            {/*Todo: logout button*/}
                        </div>
                    </Toolbar>
                </AppBar>

                <Container className={"TY-FirstTimeSetup-container"} maxWidth="lg">

                    {/* Main content */}
                    <Grid
                        container
                        spacing={0}
                        direction="column"
                        justifyContent="center"
                        style={{ minHeight: "90vh" }}
                    >

                        {/* Main content */}
                        <Grid item xs={10}>
                            <Typography variant="h2" color="textPrimary">
                                {/* Something like "Hi, Ed6767!" */}
                                {i18n.t("login:firstTimeSetup.title", {user: Teyora.TY.CurrentUser.username.split(":")[1]})}
                            </Typography>
                            <Typography variant="h6" color="textPrimary">
                                {t("login:firstTimeSetup.welcome")}
                            </Typography>
                            <br/>
                            <Typography variant="body1" color="textPrimary">
                                {t("login:firstTimeSetup.welcome2")}
                            </Typography>
                            <br/>
                            
                            <Paper elevation={3}>
                                <Box paddingTop={2} paddingBottom={2}>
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

export default withTranslation()(FirstTimeSetup);