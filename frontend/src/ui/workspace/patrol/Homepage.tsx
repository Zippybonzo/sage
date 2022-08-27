import {  People } from "@mui/icons-material";
import { Avatar, Button, Container, Link, List, ListItem, ListItemAvatar, ListItemText, Stack, Typography } from "@mui/material";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { TY_FRONTEND_VERSION } from "../../../../../common/src/Constants";
import Teyora from "../../../App";
import TeyoraUI from "../../TeyoraUI";
import { createState, useState } from "@hookstate/core";
import { TeyoraPatrol } from "./TeyoraPatrol";

const GLtestState = createState(0);

export default function Homepage() {
    const { t } = useTranslation();
    const testState = useState(GLtestState);
    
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
            testState.set(testState.get() + 1);
        }}>
            Count: {testState.get()}
        </Button>

        <Button onClick={()=>{
            TeyoraPatrol.TP.openWikiPage("enwiki", "Vincent van Gogh", true);
        }}>
            Open test page
        </Button>

        <Button onClick={()=>{
            TeyoraUI.playSound("cough");
        }}>
            Test sound
        </Button>
        
    </Container>;
}