import * as React from "react";
import DialogTitle from "@material-ui/core/DialogTitle";
import Dialog from "@material-ui/core/Dialog";
import DialogContent from "@material-ui/core/DialogContent";
import DialogContentText from "@material-ui/core/DialogContentText";
import {TYWordmark} from "../components/TYLogo";
import {ITYWindowProps} from "../../App";
import Button from "@material-ui/core/Button";
import "../style/login.css";
import FullPageImage from "../components/FullPageImage";
import { withTranslation } from "react-i18next";
import { Box } from "@material-ui/core";
import SelectLangButtonAndDialog from "../dialogs/SelectLangButtonAndDialog";

/**
 * The UILoginWindow is a Teyora window with a login button that leads to an OAuth verification page,
 * which is used to request access from a Wikipedia user to use their account for Teyora's tools.
 **/
class UILoginWindow extends React.Component<ITYWindowProps> {

    /**
     * Renders the window.
     **/
    render() : JSX.Element {
        const { t } = this.props; // These are filled in by the withTranslation() decorator.
        return (<div>
            <FullPageImage image="/images/backdrops/BigOldDam.jpg" />
            <Dialog
                className={"TY-login"}
                open={true}
                PaperProps={{style: {padding: "64px 0"}}}
                maxWidth={"xs"}>
                <DialogTitle style={{textAlign: "center"}}>
                    <TYWordmark />
                </DialogTitle>
                <DialogContent className={"TY-login-content"}>
                    <DialogContentText>{t("login:loginDialog.welcome")}</DialogContentText>
                    <DialogContentText>
                        {t("login:loginDialog.content")}
                    </DialogContentText>

                    {/* Log in button redirects to WMF thing, this will generate and store us a JWT */}
                    <Button 
                        variant={"contained"}
                        onClick={()=>{window.location.href="/api/oauth/wmf/redirect";}}
                    >
                        {t("login:loginDialog.serviceProviders.wikimedia")}
                    </Button>

                    {/* Button with icon to switch languages - translations.json is the root and contains metadata about languages */}
                    <Box sx={{mt: 2}}>
                        <SelectLangButtonAndDialog />
                    </Box>

                </DialogContent>
            </Dialog>
        </div>);
    }
}

export default withTranslation()(UILoginWindow);