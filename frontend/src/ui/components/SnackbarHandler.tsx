import * as React from "react";
import { RedWarnContext } from "../../App";
import {OptionsObject, ProviderContext, withSnackbar} from "notistack";

export class SnackbarHandler extends React.Component<ProviderContext, any, any> {

    showSnackbar(text : string, options : OptionsObject) : void {
        this.props.enqueueSnackbar(text, options);
    }

    render() : JSX.Element {
        return <RedWarnContext.Consumer>
            {context => {
                context.rw.snackbarHandler = this;
                return "";
            }}
        </RedWarnContext.Consumer>;
    }

}

export default withSnackbar(SnackbarHandler);