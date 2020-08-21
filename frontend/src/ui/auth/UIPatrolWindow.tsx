import * as React from "react";
import {IRWWindowProps} from "../../App";
import AppBar from "@material-ui/core/AppBar";
import Toolbar from "@material-ui/core/Toolbar";
import { RWWordmarkPrimaryContrasted } from "../components/RWLogo";
import {IconButton, Avatar, Drawer} from "@material-ui/core";
import Tooltip from "@material-ui/core/Tooltip";
import "../style/patrol.css";
import FindInPage from "@material-ui/icons/FindInPage";
import Lock from "@material-ui/icons/Lock";
import Menu from "@material-ui/icons/Menu";
import NotificationImportant from "@material-ui/icons/NotificationImportant";
import WatchLater from "@material-ui/icons/WatchLater";
import Typography from "@material-ui/core/Typography";
import {RecentChangesPatrolEntry} from "../../patrol/RecentChangesPatrolManager";

/**
 * RedWarn Patrol Window Context interface.
 */
interface RedWarnPatrolContext {

    patrolWindow : UIPatrolWindow;

}

/**
 * RedWarn Patrol Window State.
 */
interface IUIPatrolWindowState {

    recentChangesDrawerOpen: boolean;

}

/**
 * RedWarn Patrol Window Context.
 */
const UIPatrolContext = React.createContext(({
    patrolWindow: null
} as RedWarnPatrolContext));

/**
 * The actual "RedWarn" part of "RedWarn", the UIPatrolWindow is where recent changes are patrolled and
 * reverted.
 **/
export default class UIPatrolWindow extends React.Component<IRWWindowProps, IUIPatrolWindowState> {

    // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
    constructor(props : any, state : any) {
        super(props, state);

        this.state = {
            recentChangesDrawerOpen: true
        };
    }

    render() : JSX.Element {
        return <div className={"rw-patrol"}>
            <UIPatrolContext.Provider value={{
                patrolWindow: this
            }}>
                <UIPatrolHeader />
                <UIPatrolBody />
            </UIPatrolContext.Provider>
        </div>;
    }


    /**
     * Changes the state of the drawer to either opened or not opened.
     **/
    setRecentChangesDrawerState(open? : boolean) : void {
        if (open == null) open = !this.state.recentChangesDrawerOpen;

        this.setState({
            recentChangesDrawerOpen: open
        });
    }

}

/**
 * The header for the {@link UIPatrolWindow}. This includes the RW logo, and the user account menu.
**/
export class UIPatrolHeader extends React.Component<{hotdog? : boolean}> {

    static contextType = UIPatrolContext;

    render() : JSX.Element {
        return <AppBar position="static" className={"rw-patrol-header"}>
            <Toolbar
                disableGutters={true}
                className={"rw-patrol-header-toolbar"}
                color="primary">
                <div className={"rw-patrol-header-left"}>
                    <IconButton
                        onClick={() => {
                            this.context.patrolWindow.setRecentChangesDrawerState();
                        }}
                        color="inherit">
                        {
                            this.props.hotdog == true ?
                                <img src={"images/hotdog.svg"}  alt={"Hot Dog"}/> : <Menu />
                        }
                    </IconButton>
                    <RWWordmarkPrimaryContrasted />
                </div>
                <UIPatrolHeaderTools
                    className={"rw-patrol-header-center"}/>
                <div className={"rw-patrol-header-right"}>
                    <UIPatrolHeaderPageInfo />
                    <IconButton color="inherit">
                        <Avatar>RW</Avatar>
                    </IconButton>
                </div>
            </Toolbar>
        </AppBar>;
    }

}

/**
 * The tools found at the center of the {@link UIPatrolHeader}. If an article is not selected, this component
 * needs to be hidden.
 **/
export class UIPatrolHeaderTools extends React.Component<{className? : string}> {

    render() : JSX.Element {
        return <div className={`rw-patrol-tools ${this.props.className ?? ""}`}>
            <Tooltip
                title={"Manage Page Protection"}>
                <IconButton color="inherit">
                    <Lock />
                </IconButton>
            </Tooltip>
            <Tooltip
                title={"Alert on Change"}>
                <IconButton color="inherit">
                    <NotificationImportant />
                </IconButton>
            </Tooltip>
            <Tooltip
                title={"Inspector"}>
                <IconButton color="inherit">
                    <FindInPage />
                </IconButton>
            </Tooltip>
            <Tooltip
                title={"Latest Revision"}>
                <IconButton color="inherit">
                    <WatchLater />
                </IconButton>
            </Tooltip>
        </div>;
    }

}

/**
 * The page info found at the right of the {@link UIPatrolHeader}. If an article is not selected, this
 * component needs to be hidden.
 **/
export class UIPatrolHeaderPageInfo extends React.Component<{className? : string}> {

    render() : JSX.Element {
        return <div className={`rw-patrol-pageinfo ${this.props.className}`}>
            <Typography variant="h6">
                Wikipedia:RedWarn
            </Typography>
            <Typography variant="caption">
                Ed6767 | 971920621
            </Typography>
        </div>;
    }

}

/**
 * The body for the {@link UIPatrolWindow}. This includes the recent changes panel, article difference panel,
 * article info and user info panel, and other related drawers.
 **/
export class UIPatrolBody extends React.Component {

    static contextType = UIPatrolContext;

    // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
    constructor(props : any, state : any) {
        super(props, state);
    }

    render() : JSX.Element {
        return <div className={"rw-patrol-body"}>
            <Drawer
                PaperProps={{
                    className: "rw-patrol-recentchanges"
                }}
                className="rw-patrol-recentchanges-container"
                variant="persistent"
                anchor="left"
                open={this.context.patrolWindow.state.recentChangesDrawerOpen}>
                <div>
                    <UIPatrolRCEntry patrolEntry={{
                        revisionId: "1238790134",
                        page: "User:Sandbox for user warnings/sandbox",
                        tags: [],
                        editor: {
                            id: "13410291203",
                            username: "Sandbox for user warnings"
                        },
                        bytes: 0,
                        summary: "a"
                    }} />
                    <UIPatrolRCEntry patrolEntry={{
                        revisionId: "1238790134",
                        page: "List of people who died on the toilet",
                        tags: [],
                        editor: {
                            id: "13410291203",
                            username: "Chlod"
                        },
                        bytes: -124,
                        summary: "unsourced"
                    }} />
                    <UIPatrolRCEntry patrolEntry={{
                        revisionId: "1238790134",
                        page: "Main Page",
                        tags: [],
                        editor: {
                            id: "13410291203",
                            username: "ClueBot NG"
                        },
                        bytes: 12125,
                        summary: "Reverted edits by [[Special:Contributions/127.0.0.1|127.0.0.1]] to last edit by [[User:Ed6767|Ed6767]]."
                    }} />
                    <UIPatrolRCEntry patrolEntry={{
                        revisionId: "1238790134",
                        page: "Main Page",
                        tags: [],
                        editor: {
                            id: "13410291203",
                            username: "127.0.0.1"
                        },
                        bytes: -12125,
                        summary: "lolololololololololololol"
                    }} />
                    <UIPatrolRCEntry patrolEntry={{
                        revisionId: "1238790134",
                        page: "Wikipedia:RedWarn",
                        tags: [],
                        editor: {
                            id: "13410291203",
                            username: "Ed6767"
                        },
                        bytes: 501,
                        summary: "added content(?)"
                    }} />
                </div>
            </Drawer>
        </div>;
    }

}

/**
 * An entry for the recent changes panel. This takes in a {@link RecentChangesPatrolEntry} for its
 * information.
 **/
export class UIPatrolRCEntry extends React.Component<{patrolEntry : RecentChangesPatrolEntry}> {

    render() : JSX.Element {
        const entryClasses = ["rw-patrol-bytes"];

        if (this.props.patrolEntry.bytes > 0)
            entryClasses.push("rw-patrol-bytes-positive");
        else if (this.props.patrolEntry.bytes != 0)
            entryClasses.push("rw-patrol-bytes-negative");

        if (Math.abs(this.props.patrolEntry.bytes) >= 1000)
            entryClasses.push("rw-patrol-bytes-large");

        const bytes =
            this.props.patrolEntry.bytes <= 0 ?
                this.props.patrolEntry.bytes : `+${this.props.patrolEntry.bytes}`;

        return <div
            className={"rw-patrol-recentchanges-entry"}
            data-rw-edit-id={this.props.patrolEntry.revisionId}>
            <Typography variant="h6">
                {this.props.patrolEntry.page}
                <span className={
                    entryClasses.join(" ")
                }>({bytes})</span>
            </Typography>
            <Typography variant="caption" style={{
                fontStyle: "italic"
            }}>{this.props.patrolEntry.summary}</Typography>
        </div>;
    }

}