import * as React from "react";
import {Drawer} from "@material-ui/core";
import Paper from "@material-ui/core/Paper";
import DynamicFeed from "@material-ui/icons/DynamicFeed";
import Typography from "@material-ui/core/Typography";
import {UIPatrolContext} from "./Contexts";
import ExpandedMWRecentChange from "../../../../common/src/objects/ExpandedMWRecentChange";

/**
 * The recent changes panel for the {@link UIPatrolBody}.
 **/
export class UIPatrolRCPanel extends React.Component {

    static contextType = UIPatrolContext;

    constructor(props : unknown, state : unknown) {
        super(props, state);

        this.context.rcPatrolManager.registerCallback("add", () => {
            this.setState({});
        });
        this.context.rcPatrolManager.registerCallback("update", () => {
            this.setState({});
        });
    }

    render() : JSX.Element {
        const entries = this.context.rcPatrolManager.enumerate().map(
            (entry : ExpandedMWRecentChange) =>
                <UIPatrolRCEntry key={entry.revision.new} patrolEntry={entry}/>
        );
        return <Drawer
            PaperProps={{
                className: "rw-patrol-recentchanges scroll-left"
            }}
            className={"rw-patrol-recentchanges-container" + (
                this.context.patrolWindow.state.recentChangesDrawerOpen ? "" : " inactive"
            )}
            variant="persistent"
            anchor="left"
            open={this.context.patrolWindow.state.recentChangesDrawerOpen}>
            <div>
                {entries}
                <Paper
                    elevation={0}
                    square={true}
                    className={"rw-patrol-recentchanges-end"}
                    onClick={() => {
                        this.context.patrolWindow.setState({
                            activeEntry: null
                        });
                    }}>
                    <DynamicFeed/><br/>
                    <Typography variant={"caption"}>
                        It looks like that&apos;s the end.
                    </Typography>
                </Paper>
            </div>
        </Drawer>;
    }
}

/**
 * An entry for the recent changes panel. This takes in a {@link ExpandedMWRecentChange} for its
 * information.
 **/
export class UIPatrolRCEntry extends React.Component<{
    patrolEntry : ExpandedMWRecentChange
}> {

    static contextType = UIPatrolContext;

    render() : JSX.Element {
        const entryBytesClasses = ["rw-patrol-bytes"];

        if (this.props.patrolEntry.bytes > 0)
            entryBytesClasses.push("rw-patrol-bytes-positive");
        else if (this.props.patrolEntry.bytes != 0)
            entryBytesClasses.push("rw-patrol-bytes-negative");

        if (Math.abs(this.props.patrolEntry.bytes) >= 1000)
            entryBytesClasses.push("rw-patrol-bytes-large");

        return <Paper
            elevation={
                this.context.patrolWindow.state.activeEntry == null ? 0 :
                    (this.context.patrolWindow.state.activeEntry.revision.new === this.props.patrolEntry.revision.new
                        ? 8 : 0)
            }
            square={true}
            className={"rw-patrol-recentchanges-entry"}
            data-rw-rev-active={
                this.context.patrolWindow.state.activeEntry != null ?
                    (this.context.patrolWindow.state.activeEntry.revision.new === this.props.patrolEntry.revision.new ?
                        "true" : "false") : undefined
            }
            onClick={() => {
                this.context.patrolWindow.setState({
                    activeEntry: this.props.patrolEntry
                });
            }}>
            <div className={"rw-patrol-recentchanges-overlay"} />
            <Typography
                variant="h6"
                className={"rw-patrol-recentchanges-pagename"}>
                <div>{this.props.patrolEntry.title}</div>
            </Typography>
            <div className={"rw-patrol-recentchanges-metainfo"}>
                <small>
                    <span className={
                        entryBytesClasses.join(" ") // x byte(s if != 1)
                    }>
                        {
                            Math.abs(this.props.patrolEntry.bytes).toLocaleString()
                        } {
                            Math.abs(this.props.patrolEntry.bytes) !== 1 ? "bytes" : "byte"
                        } {
                            Math.sign(this.props.patrolEntry.bytes) === -1 ? "removed" : "added"
                        }
                    </span>
                    |
                    <span className={"rw-patrol-recentchanges-editor-username"}>
                        {this.props.patrolEntry.user}
                    </span>
                </small>
            </div>
            <Typography
                variant="caption"
                style={{
                    fontStyle: "italic"
                }}>
                <div dangerouslySetInnerHTML={{__html: this.props.patrolEntry.comment}}/>
            </Typography>
        </Paper>;
    }

}