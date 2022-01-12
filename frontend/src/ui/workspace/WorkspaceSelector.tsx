// This is where the user selects the workspace they'd like to use
import * as React from "react";
import {TYWordmarkPrimaryContrasted} from "../components/TYLogo";
import { withTranslation } from "react-i18next";
import { Box, AppBar, Toolbar, Container, Grid, Paper, IconButton, Tooltip } from "@mui/material";
import SelectLangButtonAndDialog from "../dialogs/SelectLangButtonAndDialog";
import TeyoraUI from "../TeyoraUI";
import { LocalisedButtons } from "../LocalisedButtons";
import { ITYWindowProps } from "../../App";


            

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
                <h1>Hello</h1>
            </Box>
        );
    }
}

export default withTranslation()(WorkplaceSelector);