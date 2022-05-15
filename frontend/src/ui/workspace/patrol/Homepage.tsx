import {  People } from "@mui/icons-material";
import { Avatar, Button, Container, Link, List, ListItem, ListItemAvatar, ListItemText, Stack, Typography } from "@mui/material";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { TY_FRONTEND_VERSION } from "../../../../../common/src/Constants";
import Teyora from "../../../App";
import TeyoraUI from "../../TeyoraUI";
import { ContentTabContentProps, TeyoraPatrol } from "./TeyoraPatrol";

export default function Homepage(props: ContentTabContentProps) {
    const { t } = useTranslation();
    const savedState = props.savedState() || { testState: 0 };
    const [testState, setTestState] = React.useState(savedState.testState || 0);
    return <Container>
        <Typography variant="h4">
            {t("patrol:home.title", {version: TY_FRONTEND_VERSION, user: TeyoraUI.getUserRef()})}
        </Typography>
        <Typography variant="h6">
            {t("patrol:home.subtitle", {workspaceName: Teyora.TY.WorkspaceManager.currentWorkspace.meta.workspaceName })}
        </Typography>
        <br/>
        <Typography variant="h6" sx={{
            fontWeight: 200,
        }}>
            {t("patrol:home.quickOptionsTitle")}
        </Typography>
        {/* Quick actions */}
        <List sx={{ width: "100%" }}>
            {/* Add or remove members (owner only) */}
            <ListItem>
                <ListItemAvatar>
                    <Avatar>
                        <People /> 
                    </Avatar>
                </ListItemAvatar>
                <ListItemText
                    primary={t("patrol:home.quickActions.addOrRemoveMembers.title")}
                    secondary={<Stack>
                        {t("patrol:home.quickActions.addOrRemoveMembers.description")}
                        <Link>{t("patrol:home.quickActions.addOrRemoveMembers.actionButton")}</Link>
                    </Stack>}
                />
            </ListItem>
        </List>
        <Button onClick={()=>{
            setTestState(testState + 1);
            TeyoraPatrol.TP.saveCurrentTabState({testState: testState + 1});
        }}>
            Count: {testState}
        </Button>
        
    </Container>;
}