// This is where the user selects the workspace they'd like to use
import * as React from "react";
import {TYWordmarkPrimaryContrasted} from "../components/TYLogo";
import { withTranslation } from "react-i18next";
import { Box, AppBar, Toolbar, Container, Grid, Paper, IconButton, Tooltip } from "@mui/material";
import SelectLangButtonAndDialog from "../dialogs/SelectLangButtonAndDialog";
import TeyoraUI from "../TeyoraUI";
import { LocalisedButtons } from "../LocalisedButtons";
import Teyora, { ITYWindowProps } from "../../App";
import WorkspaceSelectorAppBar from "./WorkspaceSelectorAppBar";
import "../style/WorkspaceSelector.css";
import ProfileEditor from "../components/profile/ProfileEditor";


            

class WorkplaceSelector extends React.Component<ITYWindowProps> {
    render() {
        return (
            <Box
                className={"TY-FirstTimeSetup"}
                sx={{
                    margin: 0,
                    padding: 0,
                    bgcolor: "background.default",
                    color: "text.primary",
                }}
            >
                <WorkspaceSelectorAppBar />
                <h1>Hello {TeyoraUI.getUserRef()}!</h1>
                <h2>{Teyora.TY.CurrentProfile.profile.bio}</h2>
            </Box>
        );
    }
}

export default withTranslation()(WorkplaceSelector);