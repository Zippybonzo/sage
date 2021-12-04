import * as React from "react";
import DialogTitle from "@material-ui/core/DialogTitle";
import Dialog from "@material-ui/core/Dialog";
import DialogContent from "@material-ui/core/DialogContent";
import DialogContentText from "@material-ui/core/DialogContentText";
import {ITYWindowProps} from "../../App";
import Button from "@material-ui/core/Button";
import "../style/login.css";
import { DialogActions} from "@material-ui/core";
import FullPageImage from "../components/FullPageImage";

/**
 * The UIAccountSuspendedWindow will show if a user is supsended from the Teyora service
 **/
export default class UIAccountSuspendedWindow extends React.Component<ITYWindowProps> {

    /**
     * Renders the window.
     **/
    render() : JSX.Element {
        return (
            <div>
                <FullPageImage image="/images/backdrops/RedTunnel.jpg" />
                <Dialog
                    open={true}>
                    <DialogTitle>Account Suspended</DialogTitle>
                    <DialogContent>
                        <DialogContentText>
                            It has been deemed necessary to suspend your use of Teyora with immediate effect.
                        </DialogContentText>
                        <DialogContentText>
                            {this.props.message}
                        </DialogContentText>
                        <DialogContentText>
                            The purpose of an account suspension is not as a punishment, rather, it is to prevent disruption and abuse to our services and
                            Wiki communities.
                            You cannot use Teyora while your account is suspended. 
                            Teyora has a zero tolerance policy for abuse and sockpuppetry.
                            Any appeals are discretionary and subject to the appeals policy.
                            Email appeals@Teyora.org to appeal this suspension.
                        </DialogContentText>
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={()=>window.location.replace("/api/logout")}>LOG OUT</Button>
                    </DialogActions>
                </Dialog>
            </div>
        );
    }

}