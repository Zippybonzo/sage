import * as React from "react";
import Paper from "@material-ui/core/Paper";
import {UIPatrolContext} from "./Contexts";
import {Typography} from "@material-ui/core";
import {RecentChangesPatrolEntry} from "../../patrol/RecentChangesPatrolManager";

/**
 * The review and reversion panel for the {@link UIPatrolBody}.
 **/
export class UIPatrolReviewPanel extends React.Component {

    static contextType = UIPatrolContext;

    // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
    constructor(props : any, state : any) {
        super(props, state);
    }

    render() : JSX.Element {
        return <Paper
            className={"rw-patrol-review"}
            elevation={this.context.patrolWindow.state.activeEntry == null ? 0 : 8}
            square={true}>
            {
                this.context.patrolWindow.state.activeEntry == null ?
                    [

                    ] : [
                        <UIPatrolReviewRevisionPanel key={"revPanel"}/>,
                        <UIPatrolReviewPageInfoPanel key={"infoPanel"} />
                    ]
            }
        </Paper>;
    }
}

/**
 * The extra page information panel for the {@link UIPatrolReviewPanel}.
 **/
export class UIPatrolReviewRevisionPanel extends React.Component {

    static contextType = UIPatrolContext;

    // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
    constructor(props : any, state : any) {
        super(props, state);
    }

    render() : JSX.Element {
        const activeEntry : RecentChangesPatrolEntry = this.context.patrolWindow.state.activeEntry;

        const entryBytesClasses = ["rw-patrol-bytes"];

        if (activeEntry.bytes > 0)
            entryBytesClasses.push("rw-patrol-bytes-positive");
        else if (activeEntry.bytes != 0)
            entryBytesClasses.push("rw-patrol-bytes-negative");

        if (Math.abs(activeEntry.bytes) >= 1000)
            entryBytesClasses.push("rw-patrol-bytes-large");

        return <div
            className={"rw-patrol-review-rev"}>
            <div className={"rw-patrol-review-rev-pageinfo"}>
                <Typography
                    noWrap={true}
                    className={"rw-patrol-review-rev-pagetitle"}
                    variant={"h3"}>
                    {activeEntry.page}
                </Typography>

                <Typography
                    className={"rw-patrol-review-rev-editinfo"}
                    variant={"caption"}>
                    <span className={
                        entryBytesClasses.join(" ")
                    }>
                        {Math.abs(activeEntry.bytes).toLocaleString()} bytes {
                            (Math.sign(activeEntry.bytes) === -1 ?
                                "removed" : "added")
                        }
                    </span>
                        |
                    <span className={"rw-patrol-review-rev-editor"}>
                        <span><a href={"#"}>{activeEntry.editor.username}</a></span>
                        <span>(<a href={"#"}>talk</a> • <a href={"#"}>contribs</a>)</span>
                    </span>
                </Typography>

                <Typography
                    className={"rw-patrol-review-rev-editsummary"}
                    variant={"body1"}>
                    {activeEntry.summary}
                </Typography>
            </div>
        </div>;
    }
}

/**
 * The extra page information panel for the {@link UIPatrolReviewPanel}.
 **/
export class UIPatrolReviewPageInfoPanel extends React.Component {

    static contextType = UIPatrolContext;

    // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
    constructor(props : any, state : any) {
        super(props, state);
    }

    render() : JSX.Element {
        return <Paper
            className={"rw-patrol-review-pageinfo" + (
                this.context.patrolWindow.state.extraPageInfoDrawerOpen ? " open" : ""
            )}
            elevation={10}
            square>
        </Paper>;
    }
}