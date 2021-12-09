// The dialog used for messages, prompts etc.
import * as React from "react";
import DialogTitle from "@material-ui/core/DialogTitle";
import Dialog from "@material-ui/core/Dialog";
import DialogContent from "@material-ui/core/DialogContent";
import DialogContentText from "@material-ui/core/DialogContentText";
import Button from "@material-ui/core/Button";
import { DialogActions } from "@material-ui/core";

export interface MessageBoxButton {
    label: string;
    onClick: () => void;
}

export interface MessageBoxProps {
    title: string;
    message: string;
    buttons: MessageBoxButton[];
    onClose: () => void;
}

/**
 * The AppCrash will show if the app has an unexpected error and can't continue.
 **/
export default class MessageBox extends React.Component<MessageBoxProps> {

    constructor(props: MessageBoxProps) {
        super(props);
    }

    /**
     * Renders the window.
     **/
    render() : JSX.Element {
        return <Dialog
            open={true}>
            <DialogTitle>{this.props.title}</DialogTitle>
            <DialogContent>
                <DialogContentText>
                    {this.props.message}
                </DialogContentText>
            </DialogContent>
            <DialogActions>
                {this.props.buttons.map((button, index) => {
                    return <Button
                        key={index}
                        onClick={button.onClick}>
                        {button.label}
                    </Button>;
                })}
            </DialogActions>
        </Dialog>;
    }

}