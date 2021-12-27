import * as React from "react";
import AppBar from "@material-ui/core/AppBar";
import Toolbar from "@material-ui/core/Toolbar";
import {Avatar, IconButton} from "@material-ui/core";
import Menu from "@material-ui/icons/Menu";
import {TYWordmarkPrimaryContrasted} from "../components/TYLogo";
import Tooltip from "@material-ui/core/Tooltip";
import Lock from "@material-ui/icons/Lock";
import NotificationImportant from "@material-ui/icons/NotificationImportant";
import FindInPage from "@material-ui/icons/FindInPage";
import WatchLater from "@material-ui/icons/WatchLater";
import SupervisedUserCircle from "@material-ui/icons/SupervisedUserCircle";
import Cancel from "@material-ui/icons/Cancel";
import Typography from "@material-ui/core/Typography";
import {UIPatrolContext} from "./Contexts";
import Info from "@material-ui/icons/Info";
import Teyora from "../../App";
import TeyoraUI from "../TeyoraUI";


/**
 * The header for the {@link UIPatrolWindow}. This includes the TY logo, and the user account menu.
 **/
export class UIPatrolHeader extends React.Component<{hotdog? : boolean}> {

    render() : JSX.Element {
        return <UIPatrolContext.Consumer>
            {
                context => <AppBar position="static" className={"TY-patrol-header"}>
                    <Toolbar
                        disableGutters={true}
                        className={"TY-patrol-header-toolbar"}
                        color="primary">
                        <div className={"TY-patrol-header-left"}>
                            <IconButton
                                onClick={() => {
                                    context.patrolWindow.setRecentChangesDrawerState();
                                }}
                                color="inherit">
                                {
                                    this.props.hotdog == true ?
                                        <img src={"images/hotdog.svg"} alt={"Hot Dog"}/> : <Menu />
                                }
                            </IconButton>
                            <TYWordmarkPrimaryContrasted />
                        </div>
                        <UIPatrolHeaderTools
                            className={"TY-patrol-header-center"}/>
                        <div className={"TY-patrol-header-right"}>
                            <UIPatrolHeaderPageInfo />
                            {
                                context.patrolWindow.state.activeEntry != null ?
                                    <IconButton
                                        onClick={() => {
                                            context.patrolWindow.setExtraPageInfoState();
                                        }}
                                        color="inherit">
                                        <Info />
                                    </IconButton> : undefined
                            }
                            <IconButton color="inherit">
                                {/* Todo: Replace with actual profile icon */}
                                <Avatar alt={Teyora.TY.CurrentUser.username} src="/images/profilePictures/ACoolTower.jpg"></Avatar>
                            </IconButton>
                        </div>
                    </Toolbar>
                </AppBar>
            }
        </UIPatrolContext.Consumer>;
    }

}

/**
 * The tools found at the center of the {@link UIPatrolHeader}. If an article is
 * not selected, this component needs to be hidden.
 **/
export class UIPatrolHeaderTools extends React.Component<{className? : string}> {

    render() : JSX.Element {
        return <div className={`TY-patrol-tools ${this.props.className ?? ""}`}>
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
                title={"Test Messagebox"}>
                <IconButton color="inherit" onClick={()=>TeyoraUI.showAlertBox("Hello")}>
                    <FindInPage />
                </IconButton>
            </Tooltip>
            <Tooltip
                title={"Test block screen"}>
                <IconButton color="inherit" onClick={()=>Teyora.TY.setState({activeWindow: Teyora.TY.AccountSuspendedError()})}>
                    <WatchLater />
                </IconButton>
            </Tooltip>
            <Tooltip
                title={"Log out temp"}>
                <IconButton color="inherit" onClick={async ()=>{
                    // Show an alert box asking if the user is sure they want to log out
                    const result = await TeyoraUI.showAlertBox("Are you sure you want to log out?", `Log out of ${Teyora.TY.CurrentUser.username}`, ["Yes", "No"]);
                    if (result == "Yes") window.location.replace("/api/logout");
                }}>
                    <SupervisedUserCircle />
                </IconButton>
            </Tooltip>
            <Tooltip
                title={"Exit Revision"}>
                <UIPatrolContext.Consumer>
                    {
                        context => <IconButton
                            color={"inherit"}
                            onClick={() => {
                                context.patrolWindow.setState({
                                    activeEntry: null
                                });
                            }}>
                            <Cancel />
                        </IconButton>
                    }
                </UIPatrolContext.Consumer>
            </Tooltip>
        </div>;
    }

}

/**
 * The page info found at the right of the {@link UIPatrolHeader}. If an article is
 * not selected, this component needs to be hidden.
 **/
export class UIPatrolHeaderPageInfo extends React.Component<{className? : string}> {

    render() : JSX.Element {
        return <UIPatrolContext.Consumer>
            {
                context => <div className={`TY-patrol-pageinfo ${this.props.className ?? ""}`}>
                    <Typography variant="h6">
                        {context.patrolWindow.state.activeEntry != null ?
                            context.patrolWindow.state.activeEntry.page : ""}
                    </Typography>
                    <Typography variant="caption">
                        {/* TODO: Add user cards and things */}
                        {context.patrolWindow.state.activeEntry != null ?
                            context.patrolWindow.state.activeEntry.user.user_text : ""}
                    </Typography>
                </div>
            }
        </UIPatrolContext.Consumer>;
    }

}