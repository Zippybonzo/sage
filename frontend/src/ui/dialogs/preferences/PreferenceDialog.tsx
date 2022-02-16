import { Box, Button, Dialog, Tab, Tabs, Typography } from "@mui/material";
import * as React from "react";
import { withTranslation } from "react-i18next";
import Teyora, { ITYWindowProps } from "../../../App";
import i18n from "../../../i18n";
import TeyoraUI from "../../TeyoraUI";

interface TabContainerProps {
    children?: React.ReactNode;
    index: number;
    value: number;
  }

class PreferenceDialog extends React.Component<ITYWindowProps> {
    state = {
        currentTab: 0
    };

    handleChange = (event: React.ChangeEvent<unknown>, newValue: number) => {
        this.setState({ currentTab: newValue });
    };

    tabContainer(props: TabContainerProps) {
        const { children, index, value, ...other } = props;
        return (
            <div
                role="tabpanel"
                hidden={value !== index}
                id={`vertical-tabpanel-${index}`}
                aria-labelledby={`vertical-tab-${index}`}
                {...other}
            >
                {value === index && (
                    <Box sx={{ p: 3 }}>
                        <Typography>{children}</Typography>
                    </Box>
                )}
            </div>
        );
    }

    render() {
        const { t } = this.props; // These are filled in by the withTranslation() decorator.
        return (
            <Dialog open={this.props.open} maxWidth="md" fullWidth={true}>
                <Button onClick={()=>Teyora.TY.SetPreferencesOpen(false)}>Close</Button>
                <Box sx={{ flexGrow: 1, bgcolor: "background.paper", display: "flex", height: 224 }}>
                    <Tabs
                        orientation="vertical"
                        value={this.state.currentTab}
                        onChange={this.handleChange}
                        variant="scrollable"
                        scrollButtons="auto"
                    >
                        <Tab label="Test 1" />
                        <Tab label="Test 2" />
                    </Tabs>
                    <this.tabContainer value={this.state.currentTab} index={0}>
                        Item One
                    </this.tabContainer>
                    <this.tabContainer value={this.state.currentTab} index={1}>
                        Item Two
                    </this.tabContainer>
                </Box>
            </Dialog>
        );
    }
}

export default withTranslation()(PreferenceDialog);