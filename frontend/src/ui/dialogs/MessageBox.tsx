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
    // eslint-disable-next-line no-unused-vars
    onClick: (close: ()=>void) => void;
}

export interface MessageBoxProps {
    title: string;
    message: string;
    open: boolean;
    buttons: MessageBoxButton[];
    onClose: () => void;
}


/**
 * A generic message box dialog.
 **/
export default class MessageBox extends React.Component<MessageBoxProps> {

    state = {
        open: this.props.open,
        buttons: this.props.buttons,
        onClose: this.props.onClose,
        title: this.props.title,
        message: this.props.message,
    };

    constructor(props: MessageBoxProps) {
        super(props);
    }

    // lets the dialog be reused
    public setNewProps(props : MessageBoxProps) : void {
        this.setState({
            open: props.open,
            buttons: props.buttons,
            onClose: props.onClose,
            title: props.title,
            message: props.message,
        });
    }

    public setOpen() : void {
        this.setState({
            open: true,
        });
    }

    public setClosed() : void {
        this.setState({
            open: false,
        });
    }

    /**
     * Renders the window.
     **/
    render() : JSX.Element {
        return <Dialog
            open={this.state.open}>
            <DialogTitle>{this.state.title}</DialogTitle>
            <DialogContent>
                <DialogContentText>
                    {this.state.message}
                </DialogContentText>
            </DialogContent>
            <DialogActions>
                {this.state.buttons.map((button, index) => {
                    return <Button
                        key={index}
                        onClick={()=>button.onClick(()=>{
                            // Set state to closed when closed() called
                            this.setState({open: false});
                        })}>
                        {button.label}
                    </Button>;
                })}
            </DialogActions>
        </Dialog>;
    }

}

// Create a messagebox for default
export function defaultMessageBox() : MessageBox {
    return new MessageBox({
        title: "Teyora",
        message: "This is a Teyora messagebox.",
        open: false,
        buttons: [],
        onClose: () => {
            console.log("Messagebox closed.");
        },
    });
}