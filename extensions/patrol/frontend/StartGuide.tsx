import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Box, Button, Container, Stack, Step, StepButton, StepContent, Stepper, Typography } from "@mui/material";
import { Contained, contributionsTo, LocalisedButtons, navigate, service, WorkspaceIcon } from "@sage/frontend";

export default function StartGuide(props: { onFinish: () => void }): JSX.Element {
    const { t } = useTranslation();
    const lB = LocalisedButtons();
    const { current, canManage } = service("workspaces");
    const workspace = current.useValue();
    const steps = contributionsTo("workspace.check").filter(c => !c.onlyWhenFailing);
    const [active, setActive] = React.useState(() => Math.max(0, steps.findIndex(s => !s.passes(workspace))));
    const ready = steps.every(s => !s.required || s.passes(workspace));

    return <Box sx={{ minHeight: "100vh", bgcolor: "background.default", color: "text.primary" }}>
        <Container maxWidth="md" sx={{ py: 5 }}>
            <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 3 }}>
                <WorkspaceIcon icon={workspace.workspaceConfig.icon} size={64} />
                <Box>
                    <Typography variant="h4">{t("patrol:guide.title", { name: workspace.workspaceName })}</Typography>
                    <Typography>{canManage() ? t("patrol:guide.description") : t("patrol:guide.waiting")}</Typography>
                </Box>
            </Stack>
            {canManage() && <Stepper nonLinear orientation="vertical" activeStep={active}>
                {steps.map((step, i) => {
                    const Section = contributionsTo("workspace.settings").find(s => s.id === step.settings)?.Component;
                    const passes = step.passes(workspace);
                    const last = i === steps.length - 1;
                    return <Step key={i} completed={passes}>
                        <StepButton onClick={() => setActive(i)} optional={!step.required && <Typography variant="caption">{t("patrol:guide.optional")}</Typography>}>
                            {step.title()}
                        </StepButton>
                        <StepContent>
                            <Typography sx={{ mb: 2 }}>{step.description()}</Typography>
                            {Section && <Contained><Section /></Contained>}
                            {step.required && !passes && <Alert severity="info" sx={{ mt: 2 }}>{t("patrol:guide.required")}</Alert>}
                            {!last && <Button sx={{ mt: 2 }} variant="outlined" disabled={step.required && !passes} onClick={() => setActive(i + 1)}>
                                {passes ? lB.NEXT : lB.SKIP}
                            </Button>}
                        </StepContent>
                    </Step>;
                })}
            </Stepper>}
            <Stack direction="row" spacing={1} sx={{ mt: 4 }}>
                {canManage() && <Button variant="contained" disabled={!ready} onClick={props.onFinish}>{t("patrol:guide.finish")}</Button>}
                <Button onClick={() => navigate("")}>{t("patrol:guide.leave")}</Button>
            </Stack>
        </Container>
    </Box>;
}
