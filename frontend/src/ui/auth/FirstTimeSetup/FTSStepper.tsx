/*
The stepper, and steps of the setup process.
*/

import * as React from "react";
import Box from "@mui/material/Box";
import Stepper from "@mui/material/Stepper";
import Step from "@mui/material/Step";
import StepLabel from "@mui/material/StepLabel";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import Teyora from "../../../App";
import TeyoraUI from "../../TeyoraUI";
import { LocalisedButtons } from "../../LocalisedButtons";
import { useTranslation } from "react-i18next";
import { Avatar, List, ListItem, ListItemAvatar, ListItemText } from "@mui/material";
import { AccountCircle, AddTask, FactCheck } from "@mui/icons-material";
import WikiSelector from "../../components/WikiSelector";
import { defaultWikiSupportMap } from "../../../../../common/src/objects/WikiSupportMap";


let steps:string[] = [];

export default function FTSStepper() {
    const { t } = useTranslation();
    steps = t("login:firstTimeSetup.stepSummaries").split("/");
    
    const stepContent: JSX.Element[] = [
        WelcomeStep(),
        EligibilityStep(),
    ];

    const lB = LocalisedButtons();
    const [activeStep, setActiveStep] = React.useState(0);

    const handleNext = async () => {
        if (activeStep === steps.length - 1) {
            // When complete
            TeyoraUI.showAlertBox("Done");
            return;
        }

        // When first step, check superoverlord and show warning
        if (activeStep === 0 && Teyora.TY.CurrentUser.userID === "SuperOverlord") {
            await TeyoraUI.showAlertBox(
                t("login:firstTimeSetup.SuperOverlordWarning.text"),
                t("login:firstTimeSetup.SuperOverlordWarning.title")
            );
        }

        setActiveStep((prevActiveStep) => prevActiveStep + 1);
    };

    const handleBack = () => {
        setActiveStep((prevActiveStep) => prevActiveStep - 1);
    };

    return (
        <Box sx={{ width: "100%" }}>
            <Stepper activeStep={activeStep}>
                {steps.map((label) => {
                    const stepProps: { completed?: boolean } = {};
                    const labelProps: {
                        optional?: React.ReactNode;
                    } = {};

                    return (
                        <Step key={label} {...stepProps}>
                            <StepLabel {...labelProps}>{label}</StepLabel>
                        </Step>
                    );
                })}
            </Stepper>

            
            <React.Fragment>
                
                {/* Add the active step to the page */}
                {stepContent[activeStep] || <h1>Developer error: You need more steps, or this language has too many steps</h1>}

                {/* Navigation Buttons */}
                <Box sx={{ display: "flex", flexDirection: "row", pt: 2 }}>
                    <Button
                        color="inherit"
                        disabled={activeStep === 0}
                        onClick={handleBack}
                        sx={{ mr: 1 }}
                    >
                        {lB.BACK}
                    </Button>
                    <Box sx={{ flex: "1 1 auto" }} />
                    <Button onClick={handleNext}>
                        {activeStep === steps.length - 1 ? t("login:firstTimeSetup.doneButton"): lB.NEXT}
                    </Button>
                </Box>
            </React.Fragment>
            
        </Box>
    );
}

// First Step

function WelcomeStep(): JSX.Element {
    const { t } = useTranslation();
    return <Box sx={{ width: "100%", paddingTop: "3vh", paddingLeft: "1vh" }}>
        <Typography variant="h6" gutterBottom>
            {t("login:firstTimeSetup.welcome", { user: Teyora.TY.CurrentUser.username.split(":")[1]})}
        </Typography>
        <Typography variant="body1" gutterBottom>
            {t("login:firstTimeSetup.welcomeDesc")}
        </Typography>

        <List sx={{ width: "100%" }}>
            {/* Verify your account */}
            <ListItem>
                <ListItemAvatar>
                    <Avatar>
                        <FactCheck />
                    </Avatar>
                </ListItemAvatar>
                <ListItemText primary={steps[1]} secondary={t("login:firstTimeSetup.eligibilityDescription")} />
            </ListItem>

            {/* Create a profile */}
            <ListItem>
                <ListItemAvatar>
                    <Avatar>
                        <AccountCircle />
                    </Avatar>
                </ListItemAvatar>
                <ListItemText primary={steps[2]} secondary={t("login:firstTimeSetup.profileDescription")} />
            </ListItem>

            {/* Finish */}
            <ListItem>
                <ListItemAvatar>
                    <Avatar>
                        <AddTask />
                    </Avatar>
                </ListItemAvatar>
                <ListItemText primary={steps[3]} secondary={t("login:firstTimeSetup.finishDescription")} />
            </ListItem>
        </List>
    </Box>;
}

// Second Step, eligibility
function EligibilityStep(): JSX.Element {
    const { t } = useTranslation();
    return <Box sx={{ width: "100%", paddingTop: "3vh", paddingLeft: "1vh" }}>
        <Typography variant="h6" gutterBottom>
            {t("login:firstTimeSetup.eligibility.title", { user: Teyora.TY.CurrentUser.username.split(":")[1]})}
        </Typography>
        <Typography variant="body1" gutterBottom>
            {t("login:firstTimeSetup.eligibility.desc")}
        </Typography>
        <br/>
        <WikiSelector onSelect={
            (wikiKey: string) => {
                const wiki = Teyora.TY.WikiSupport[wikiKey];
                if (!wiki.supportMap) wiki.supportMap = defaultWikiSupportMap;
                
                if (!wiki.supportMap.canBeUsedToAutoApprove) {
                    // Wiki is not eligible for approval, i.e. testwiki, spam, etc.
                    TeyoraUI.showAlertBox(
                        t("login:firstTimeSetup.eligibility.wikiNotSupported.message"),
                        t("login:firstTimeSetup.eligibility.wikiNotSupported.title")
                    );
                    return;
                }

                // Wiki can be used to auto-approve, so we can move on
                Teyora.TY.SetFullPageLoaderOpen(true); // Big loading screen

                
            }
        } />
    </Box>;
}