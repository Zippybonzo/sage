// Shown when the app crashes
import * as React from "react";
import DialogTitle from "@material-ui/core/DialogTitle";
import Dialog from "@material-ui/core/Dialog";
import DialogContent from "@material-ui/core/DialogContent";
import DialogContentText from "@material-ui/core/DialogContentText";
import {ITYWindowProps} from "../../App";
import Button from "@material-ui/core/Button";
import { DialogActions } from "@material-ui/core";
import FullPageImage from "../components/FullPageImage";
import { TY_DEBUG } from "../../../../common/src/Constants";

/**
 * The AppCrash will show if the app has an unexpected error and can't continue.
 **/
export default class AppCrash extends React.Component<ITYWindowProps> {

    /**
     * Renders the window.
     **/
    render() : JSX.Element {
        return (
            <div>
                <FullPageImage image="/images/backdrops/ColdTower.jpg" />
                <Dialog open={true}>
                    <DialogTitle>{(TY_DEBUG === "development") ? "Development Mode: React Element Crash" : "Whoops"}</DialogTitle>
                    <DialogContent>
                        <DialogContentText>
                            Unfortunately, Teyora has crashed. Your work may have been lost if no autosave was made. Here&apos;s what went wrong:
                        </DialogContentText>
                        <DialogContentText>
                            {this.props.message || "No information was provided by the crash, please open your browser console for more detailed information."} 
                        </DialogContentText>
                        <DialogContentText>
                            We always try to squish bugs before they get out into the wild, so we&apos;re sorry for the inconvenience.
                            Most bugs are fixed by reloading the page - however, if this error persists, please follow our bug reporting proccess found on
                            our Wiki page. If this crash is due to an extension, please report it to the extension developer first.
                        </DialogContentText>
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={()=>window.location.reload()}>RELOAD</Button>
                    </DialogActions>
                </Dialog>
            </div>);
    }

}