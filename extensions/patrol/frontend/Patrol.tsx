import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Box, Button, Divider, Stack, Typography } from "@mui/material";
import { Contained, contributionsTo, keyedContributionsTo, LocalisedButtons, navigate, service, ShapeLoader, urlParams, useNarrow, Workspace } from "@sage/frontend";
import { ActionBar, PaneSwitch } from "./Narrow";
import PatrolAppBar from "./PatrolAppBar";
import StartGuide from "./StartGuide";
import TabStrip from "./TabStrip";
import { useHotkeys } from "./hotkeys";
import { useTabLayout } from "./preferences";
import { paneStore, Tab, tabStore } from "./tabs";

const PANE = { bgcolor: "background.paper", borderRadius: "1rem", overflow: "hidden" } as const;

const TabContent = React.memo(({ tab }: { tab: Tab }) => <Contained>{tab.render()}</Contained>);
TabContent.displayName = "TabContent";

const isReady = (workspace: Workspace) => contributionsTo("workspace.check").every(c => !c.required || c.passes(workspace));

function Main(): JSX.Element {
    const [panelOpen, setPanelOpen] = React.useState(true);
    const { tabs, active } = tabStore.useValue();
    const chosenLayout = useTabLayout();
    const narrow = useNarrow();
    const chosenPane = paneStore.useValue();
    const layout = narrow ? "horizontal" : chosenLayout;
    const panels = keyedContributionsTo("patrol.panel");
    const subject = tabs.find(tab => tab.key === active)?.subject;
    const access = service("wikis").useRights(subject?.wikiID);
    service("wikis").usePageAccess(subject);
    useHotkeys(subject, access.rights);

    const pane = chosenPane === "details" && !subject || chosenPane === "panel" && panels.length === 0 ? "main" : chosenPane;
    const shows = (part: typeof pane) => !narrow || pane === part;
    const overlays = keyedContributionsTo("patrol.overlay").map(({ key, value: Overlay }) => <Contained key={key}><Overlay /></Contained>);

    return <Box sx={{
        height: "100vh", "@supports (height: 100dvh)": { height: "100dvh" },
        display: "flex", flexDirection: "column", overflow: "hidden",
        bgcolor: "background.default", color: "text.primary",
    }}>
        <PatrolAppBar subject={subject} access={access} onTogglePanel={() => narrow ? paneStore.set("panel") : setPanelOpen(!panelOpen)} />
        {narrow && <PaneSwitch pane={pane} hasPanel={panels.length > 0} hasDetails={Boolean(subject)} />}

        <Box sx={{ position: "relative", flex: 1, display: "flex", minHeight: 0, gap: 1, p: 1, pb: 0 }}>
            {panels.length > 0 && <Box sx={{
                ...PANE, width: narrow ? "100%" : "clamp(17rem, 24vw, 22rem)", flexShrink: 0, overflowY: "auto",
                display: shows("panel") && (narrow || panelOpen) ? "block" : "none",
            }}>
                {panels.map(({ key, value: Panel }) => <Contained key={key}><Panel /></Contained>)}
            </Box>}

            <Box sx={{ ...PANE, position: "relative", flex: 1, minWidth: 0, display: shows("main") ? "flex" : "none", flexDirection: layout === "vertical" ? "row" : "column" }}>
                <TabStrip layout={layout} />
                <Box sx={{ flex: 1, minWidth: 0, minHeight: 0 }}>
                    {tabs.map(tab => <Box key={tab.key} role="tabpanel" sx={{ height: "100%", overflow: "auto", display: tab.key === active ? "block" : "none" }}>
                        <TabContent tab={tab} />
                    </Box>)}
                </Box>
                {shows("main") && overlays}
            </Box>
            {!shows("main") && overlays}

            {subject && shows("details") && <Stack key={active} divider={<Divider />} sx={{
                ...PANE, width: narrow ? "100%" : "clamp(14rem, 20vw, 19rem)", flexShrink: 0, overflowY: "auto",
                "& > *": { flexShrink: 0 },
            }}>
                {keyedContributionsTo("patrol.sidebar").map(({ key, value: Card }) => <Contained key={key}><Card subject={subject} /></Contained>)}
            </Stack>}
        </Box>

        {narrow && pane !== "panel" && <ActionBar subject={subject} rights={access.rights} />}
        {keyedContributionsTo("patrol.statusbar").map(({ key, value: StatusBar }) => <Contained key={key}><StatusBar /></Contained>)}
    </Box>;
}

export default function Patrol(): JSX.Element {
    const { t } = useTranslation();
    const lB = LocalisedButtons();
    const workspace = service("workspaces").current.useValue();
    const [error, setError] = React.useState("");
    const [guiding, setGuiding] = React.useState(false);

    React.useEffect(() => {
        service("workspaces").load(urlParams()[0]).then(loaded => {
            const starting = contributionsTo("patrol.startTab").map((make, i) => ({ ...make(), key: -i }));
            tabStore.set({ tabs: starting, active: starting[0]?.key ?? 0 });
            paneStore.set("panel");
            setGuiding(!isReady(loaded));
        }).catch(e => setError(e.message));
    }, []);

    if (error || !workspace) {
        return <Stack spacing={2} sx={{ p: 4, maxWidth: "30rem" }}>
            {error ? <>
                <Typography variant="h6">{t("patrol:loading.error.title")}</Typography>
                <Alert severity="error">{error}</Alert>
                <Button variant="outlined" onClick={() => window.location.reload()}>{lB.RELOAD}</Button>
            </> : <>
                <Typography variant="h6">{t("patrol:loading.title")}</Typography>
                <ShapeLoader size={72} label={t("patrol:loading.title")} />
            </>}
            <Button onClick={() => navigate("")}>{lB.CANCEL}</Button>
        </Stack>;
    }

    const waiting = service("workspaces").canManage() ? guiding : !isReady(workspace);
    return waiting ? <StartGuide onFinish={() => setGuiding(false)} /> : <Main />;
}
