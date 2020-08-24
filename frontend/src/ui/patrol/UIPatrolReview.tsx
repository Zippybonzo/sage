import * as React from "react";
import {UIPatrolContext} from "./UIPatrolWindow";

/**
 * The review and reversion panel for the {@link UIPatrolBody}.
 **/
export class UIPatrolReviewPanel extends React.Component {

    static contextType = UIPatrolContext;

    // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
    constructor(props : any, state : any) {
        super(props, state);

        this.context.rcPatrolManager.registerCallback("add", () => {
            this.setState({});
        });
        this.context.rcPatrolManager.registerCallback("update", () => {
            this.setState({});
        });
    }

    // render() : JSX.Element {
    //
    // }
}