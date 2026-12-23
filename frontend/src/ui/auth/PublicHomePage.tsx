import * as React from "react";
import {SageWordmark, SageWordmarkPrimaryContrasted} from "../components/SageLogo";
import {ISageWindowProps} from "../../App";
import Button from "@mui/material/Button";
import "../style/PublicHomePage.css";
import { withTranslation } from "react-i18next";
import { Box, AppBar, Toolbar, Typography, Container, Card, CardContent, Link } from "@mui/material";
import Alert from "@mui/material/Alert";
import SelectLangButtonAndDialog from "../dialogs/SelectLangButtonAndDialog";
import { PolicyLinks } from "../policy/PolicyPage";
import NewUserWarningDialog from "./NewUserWarningDialog";


/**
 * The PublicHomePage is Sage's landing page, featuring a login button that leads to an OAuth verification page,
 * which is used to request access from a Wikipedia user to use their account for Sage's tools.
 **/

export interface PublicHomePageProps extends ISageWindowProps {
    loginError?: string;
    hideLoginButton?: boolean;
    loginErrorSeverity?: "error" | "warning" | "info";
}

class PublicHomePage extends React.Component<PublicHomePageProps> {

    state = {
        newUserWarningDialogOpen: false, // Keeps track of whether the new user warning dialog is open
    };

    /**
     * Renders the page.
     **/
    render() : JSX.Element {
        const { t } = this.props; // These are filled in by the withTranslation() decorator.

        // This is where WMF logins happen, including showing the disclaimer is not already shown
        const WMFlogin =  async () : Promise<void> => {
            // Check if the disclaimer has been shown in localStorage
            if (localStorage.getItem("sageWMFLogindisclaimerShown") === null) {
                // If not, show it
                this.setState({newUserWarningDialogOpen: true});
            } else {
                // If it has been shown, just log in
                window.location.href = "/api/oauth/wmf/redirect";
            }
        };

        // Actual rendering

        return (
            <Box className={"sage-login"} sx={{ minHeight: "100vh", "@supports (height: 100dvh)": { minHeight: "100dvh" }, display: "flex", flexDirection: "column" }}>
                <AppBar position="sticky" className={"sage-login-header"} color="primary" enableColorOnDark={true}>
                    <Toolbar
                        disableGutters={true}
                        className={"sage-login-header-toolbar"}
                        color="primary">
                        <div className={"sage-login-header-left"}>
                            <SageWordmarkPrimaryContrasted />
                        </div>
                        <div className={"sage-login-header-right"}>
                            <SelectLangButtonAndDialog buttonColor="inherit" />
                        </div>
                    </Toolbar>
                </AppBar>

                <Box component="main" sx={{ flex: 1, display: "flex", backgroundImage: "url(/images/backdrops/ColdTower.jpg)", backgroundSize: "cover", backgroundPosition: "center" }}>
                    <Container maxWidth="lg" sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "1fr 1fr" }, alignItems: "center", alignContent: "center", gap: 4, py: 4 }}>
                        <Box sx={{ textAlign: "center", "& .sage-logo": { width: { xs: "50%", md: "75%" } } }}><SageWordmark /></Box>
                        <Box>
                            <Card>
                                <CardContent>
                                    {/* Main content */}

                                    <Typography variant="h6" color="textPrimary">
                                        {t("login:welcome")}
                                    </Typography>
                                    <br/>
                                    <Typography variant="body1" color="textPrimary">
                                        {t("login:welcome2")}
                                    </Typography>
                                    <br/>
                                    {/* Log in button redirects to WMF thing, this will generate and store us a JWT */}
                                    <Button 
                                        variant={"contained"}
                                        color={"primary"}
                                        onClick={WMFlogin}
                                        disabled={this.props.hideLoginButton}
                                    >
                                        {t("login:serviceProviders.wikimedia")}
                                    </Button>
                                    { this.props.loginError &&
                                        (
                                            <span>
                                                <br/><br/>
                                                <Alert
                                                    severity={this.props.loginErrorSeverity || "error"}
                                                    variant={this.props.loginErrorSeverity == "info" ? "outlined" : "filled"}
                                                >
                                                    {t(this.props.loginError)}
                                                </Alert>
                                            </span>    
                                        )
                                    }
                                    <br/><br/>
                                    <Typography variant="body2" color="textSecondary">
                                        {t("login:disclaimer")}
                                    </Typography>
                                </CardContent>
                            </Card>
                            {/* New user warning dialog */}
                            <NewUserWarningDialog
                                open={this.state.newUserWarningDialogOpen}
                                onClose={() => this.setState({newUserWarningDialogOpen: false})}
                                onLoginButtonClick={() => {
                                    localStorage.setItem("sageWMFLogindisclaimerShown", "true");
                                    WMFlogin();
                                }}
                            />

                            
                        </Box>
                    </Container>
                </Box>

                <Box component="footer" sx={{ bgcolor: "background.default", color: "text.secondary", px: 3, py: 2, display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: 3, rowGap: 0.5 }}>
                    <Typography variant="body2">{t("login:footer.hosting")}</Typography>
                    <PolicyLinks />
                    <Link variant="body2" href="https://github.com/zippybonzo/sage" target="_blank" rel="noopener noreferrer">{t("login:footer.source")}</Link>
                </Box>
            </Box>
        );
    }
}

export default withTranslation()(PublicHomePage);