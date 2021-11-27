import * as React from "react";
import DialogTitle from "@material-ui/core/DialogTitle";
import Dialog from "@material-ui/core/Dialog";
import DialogContent from "@material-ui/core/DialogContent";
import DialogContentText from "@material-ui/core/DialogContentText";
import {TYWordmarkAuto} from "../components/TYLogo";
import {ITYWindowProps} from "../../App";
import Button from "@material-ui/core/Button";

import "../style/login.css";

/**
 * The UILoginWindow is a Teyora window with a login button that leads to an OAuth verification page,
 * which is used to request access from a Wikipedia user to use their account for Teyora's tools.
 **/
export default class UILoginWindow extends React.Component<ITYWindowProps> {

    /**
     * Renders the window.
     **/
    render() : JSX.Element {
        return <Dialog
            className={"TY-login"}
            open={true}
            PaperProps={{style: {padding: "64px 0"}}}
            maxWidth={"xs"}>
            <DialogTitle style={{textAlign: "center"}}>
                <TYWordmarkAuto />
            </DialogTitle>
            <DialogContent className={"TY-login-content"}>
                <DialogContentText>Welcome to Teyora!</DialogContentText>
                <DialogContentText>To continue, please log in with your Wikipedia account.
                    By continuing, you agree to our Terms of Service and Privacy Policy.
                </DialogContentText>
                <Button>
                    Log in with Wikimedia
                </Button>
            </DialogContent>
        </Dialog>;
    }

}