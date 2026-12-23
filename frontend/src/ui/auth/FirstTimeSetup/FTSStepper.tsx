import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, AlertTitle, Box, Button, Stack, Step, StepButton, StepContent, Stepper, Typography } from "@mui/material";
import Sage from "../../../App";
import SageUI from "../../SageUI";
import { LocalisedButtons } from "../../LocalisedButtons";
import WikiSelector from "../../components/WikiSelector";
import { defaultWikiSupportMap } from "../../../../../common/src/objects/WikiSupportMap";
import { SAGE_FRONTEND_VERIFICATION_LOADER_DELAY } from "../../../../../common/src/Constants";
import { SUPER_OVERLORD } from "../../../../../common/src/permissions";
import ProfileEditor from "../../components/profile/ProfileEditor";
import ProfilePicture from "../../components/profile/ProfilePicture";
import { ProfileEntry } from "../../../../../common/src/objects/APIEntries";
import Celebration from "../../components/Celebration";
import GuideList from "../../components/GuideList";

const hasProfile = () => Object.keys(Sage.SG.CurrentProfile).length > 0;

export default function FTSStepper(): JSX.Element {
    const { t } = useTranslation();
    const lB = LocalisedButtons();
    const user = Sage.SG.CurrentUser;
    const username = user.username.replace(/^[^:]+:/, "");
    const [active, setActive] = React.useState(user.isLocked ? 0 : hasProfile() ? 2 : 1);
    const next = () => setActive(step => step + 1);

    const steps = [
        { title: t("login:firstTimeSetup.eligibility.title"), done: !user.isLocked, open: true, Content: EligibilityStep },
        { title: t("login:firstTimeSetup.profile.title"), done: hasProfile(), open: !user.isLocked, Content: ProfileStep },
        { title: t("login:firstTimeSetup.finish.step"), done: false, open: !user.isLocked && hasProfile(), Content: FinishStep },
    ];

    return <>
        <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 3 }}>
            <ProfilePicture username={username} profilePicture={Sage.SG.CurrentProfile.profile?.profilePicture ?? ""} size={64} />
            <Box sx={{ minWidth: 0 }}>
                <Typography variant="h4" component="h1" sx={{ overflowWrap: "anywhere" }}>{t("login:firstTimeSetup.welcome", { user: username })}</Typography>
                <Typography>{t("login:firstTimeSetup.welcomeDesc")}</Typography>
            </Box>
        </Stack>

        {user.userID === SUPER_OVERLORD && <Alert severity="warning" sx={{ mb: 3, whiteSpace: "pre-line" }}>
            <AlertTitle>{t("login:firstTimeSetup.SuperOverlordWarning.title")}</AlertTitle>
            {t("login:firstTimeSetup.SuperOverlordWarning.text")}
        </Alert>}

        <Stepper nonLinear orientation="vertical" activeStep={active}>
            {steps.map(({ title, done, open, Content }, i) => <Step key={i} completed={done} disabled={!open}>
                <StepButton onClick={() => setActive(i)}>{title}</StepButton>
                <StepContent>
                    <Content onNext={next} />
                    {i < steps.length - 1 && done && <Button sx={{ mt: 2 }} variant="outlined" onClick={next}>
                        {i === 0 && !user.isApproved ? lB.SKIP : lB.NEXT}
                    </Button>}
                </StepContent>
            </Step>)}
        </Stepper>

        <Button sx={{ mt: 4 }} variant="contained" disabled={!steps[2].open} onClick={() => window.location.reload()}>
            {t("login:firstTimeSetup.complete")}
        </Button>
    </>;
}

interface StepProps { onNext: () => void }

function EligibilityStep({ onNext }: StepProps): JSX.Element {
    const { t } = useTranslation();
    const { isLocked, isApproved } = Sage.SG.CurrentUser;

    const verify = async (wikiKey: string) => {
        const wiki = Sage.SG.WikiSupport[wikiKey];
        if (!wiki.supportMap) wiki.supportMap = defaultWikiSupportMap;
        
        if (wiki.supportMap.canBeUsedToAutoApprove == false) {
            // Wiki is not eligible for approval, i.e. testwiki, spam, etc.
            SageUI.showAlertBox(
                t("login:firstTimeSetup.eligibility.wikiNotSupported.message"),
                t("login:firstTimeSetup.eligibility.wikiNotSupported.title")
            );
            return;
        }

        // Wiki can be used to auto-approve, so we can move on
        Sage.SG.SetFullPageLoaderOpen(true); // Big loading screen

        // Cosmetics, make it feel like some more work is going on whilst the load is open
        await new Promise(resolve => setTimeout(resolve, SAGE_FRONTEND_VERIFICATION_LOADER_DELAY));

        try {
            // Try to verify
            await Sage.SG.authManager.unlockAccount(wikiKey);
        } catch (error) {
            // We couldn't verify because of an error
            Sage.SG.SetFullPageLoaderOpen(false);
            SageUI.showAlertBox(
                t("login:firstTimeSetup.eligibility.error.message"),
                t("login:firstTimeSetup.eligibility.error.title")
            );
            return;
        }

        // Now we can check if the user is eligible
        Sage.SG.SetFullPageLoaderOpen(false);
        if (Sage.SG.CurrentUser.isLocked) {
            // User is not eligible
            SageUI.showAlertBox(
                t("login:firstTimeSetup.eligibility.notEligible.message"),
                t("login:firstTimeSetup.eligibility.notEligible.title")
            );
            return;
        }
        onNext();
    };

    if (isApproved && !isLocked) return <Alert severity="success">{t("login:firstTimeSetup.eligibility.alreadyApproved")}</Alert>;
    return <Stack spacing={2}>
        <Typography>{t("login:firstTimeSetup.eligibility.desc")}</Typography>
        {!isLocked && <Alert severity="info">{t("login:firstTimeSetup.eligibility.alreadyUnlocked")}</Alert>}
        <WikiSelector onSelect={verify} />
    </Stack>;
}

function ProfileStep({ onNext }: StepProps): JSX.Element {
    const { t } = useTranslation();
    const save = async (profile: ProfileEntry) => {
        Sage.SG.SetFullPageLoaderOpen(true);
        // Sleep for a bit to make it feel like the save is happening
        await new Promise(resolve => setTimeout(resolve, SAGE_FRONTEND_VERIFICATION_LOADER_DELAY));
        try {
            await Sage.SG.authManager.updateProfile(profile.profile);
        } catch (error) {
            Sage.SG.SetFullPageLoaderOpen(false);
            SageUI.showAlertBox(t("login:firstTimeSetup.profile.error.message"), t("login:firstTimeSetup.profile.error.title"));
            return;
        }
        Sage.SG.SetFullPageLoaderOpen(false);
        onNext();
    };

    return <Stack spacing={2}>
        {Sage.SG.CurrentUser.isApproved
            ? <Alert severity="success">{t("login:firstTimeSetup.profile.AccountApproved")}</Alert>
            : <Alert severity="info">{t("login:firstTimeSetup.profile.AccountNotApproved")}</Alert>}
        <Typography>{t("login:firstTimeSetup.profile.desc")}</Typography>
        <ProfileEditor user={Sage.SG.CurrentUser} profile={Sage.SG.CurrentProfile} onSave={save} />
    </Stack>;
}

function FinishStep(): JSX.Element {
    const { t } = useTranslation();
    return <>
        <Celebration />
        <Typography>{t("login:firstTimeSetup.finish.desc")}</Typography>
        <GuideList />
    </>;
}
