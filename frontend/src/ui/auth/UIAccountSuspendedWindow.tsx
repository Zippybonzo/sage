import * as React from "react";
import DialogTitle from "@material-ui/core/DialogTitle";
import Dialog from "@material-ui/core/Dialog";
import DialogContent from "@material-ui/core/DialogContent";
import DialogContentText from "@material-ui/core/DialogContentText";
import {IRWWindowProps} from "../../App";
import Button from "@material-ui/core/Button";
import "../style/login.css";
import { DialogActions} from "@material-ui/core";

/**
 * The UIAccountSuspendedWindow will show if a user is supsended from the RedWarn service
 **/
export default class UIAccountSuspendedWindow extends React.Component<IRWWindowProps> {

    /**
     * Renders the window.
     **/
    render() : JSX.Element {
        return <Dialog
            open={true}>
            <DialogTitle>Account Suspended</DialogTitle>
            <DialogContent>
                <DialogContentText>
                    It has been deemed necessary to suspend your use of RedWarn with immediate effect.
                </DialogContentText>
                <DialogContentText>
                    {this.props.message}
                </DialogContentText>
                <DialogContentText>
                    The purpose of an account suspension is not as a punishment, rather, it is to prevent disruption and abuse to our services and
                    Wiki communities.
                    You cannot use RedWarn while your account is suspended. 
                    RedWarn has a zero tolerance policy for abuse and sockpuppetry.
                    Any appeals are discretionary and subject to the appeals policy.
                    Email appeals@redwarn.org to appeal this suspension.
                </DialogContentText>
            </DialogContent>
            <DialogActions>
                <Button>LOG OUT</Button>
            </DialogActions>
        </Dialog>;
    }

}