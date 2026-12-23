import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Box, Button, ButtonBase, Card, CardActions, CardContent, Container, Paper, Stack, Typography } from "@mui/material";
import { Add, School, Settings, TravelExplore } from "@mui/icons-material";
import { api, AppHeader, can, navigate, SageUI, Shape, ShapeLoader, ShapeName, ShapeTone, Workspace, WorkspaceIcon, WorkspaceIconSpec } from "@sage/frontend";
import WorkspaceCreateDialog from "./WorkspaceCreateDialog";
import DiscoverDialog from "./DiscoverDialog";
import { ago, lastOpened, plainName, problems } from "./common";

interface Invite {
    inviteID: string;
    invitedBy: string;
    name: string;
    icon?: WorkspaceIconSpec;
    blurb: string;
}

function WorkspaceCard(props: { workspace: Workspace }): JSX.Element {
    const { t, i18n } = useTranslation();
    const { workspace } = props;
    const { blurb, icon, practice } = workspace.workspaceConfig;
    const problem = problems(workspace)[0];
    const issue = workspace.workspaceIsLocked ? t("workspaces:workspaceLocked") : problem && (problem.problem ?? problem.title)();
    const opened = lastOpened(workspace);

    return <Card className="shape-hover" sx={{ display: "flex", flexDirection: "column", minHeight: "17rem", ...(issue && { bgcolor: "action.disabledBackground" }) }}>
        <CardContent sx={{ flex: 1 }}>
            <WorkspaceIcon icon={icon} size={72} />
            <Typography variant="h5" sx={{ mt: 1.5, overflowWrap: "anywhere" }}>{workspace.workspaceName}</Typography>
            {blurb && <Typography variant="body2" gutterBottom>{blurb}</Typography>}
            <Typography variant="body2" color="text.secondary">
                {opened ? t("workspaces:lastOpened", { when: ago(opened, i18n.language) }) : t("workspaces:neverOpened")}
            </Typography>
            <Typography variant="body2" color="text.secondary">
                {practice ? t("workspaces:practice.label") : t("workspaces:memberCount", { count: workspace.workspaceParticipants.length })}
            </Typography>
            {issue && <Typography variant="body2" sx={{ fontWeight: "bold", mt: 0.5 }}>{issue}</Typography>}
        </CardContent>
        <CardActions sx={{ justifyContent: "flex-end", borderTop: 1, borderColor: "divider" }}>
            <Button disabled={workspace.workspaceIsLocked} color={issue ? "error" : "primary"}
                aria-label={t(issue ? "workspaces:fixNamed" : "workspaces:goNamed", { name: workspace.workspaceName })}
                onClick={() => navigate("workspace", workspace.sageWorkspaceID)}>
                {issue ? t("workspaces:fix") : t("workspaces:go")}
            </Button>
        </CardActions>
    </Card>;
}

export default function WorkspaceSelector(): JSX.Element {
    const { t } = useTranslation();
    const [workspaces, setWorkspaces] = React.useState<Workspace[] | null>(null);
    const [invites, setInvites] = React.useState<Invite[]>([]);
    const [error, setError] = React.useState("");
    const [dialog, setDialog] = React.useState<"create" | "discover" | null>(null);

    const load = React.useCallback(async () => {
        try {
            const [found, invited] = await Promise.all([
                api("workspaces").get<Workspace[]>("joined"), api("workspaces").get<Invite[]>("invites"),
            ]);
            const time = (w: Workspace) => lastOpened(w)?.getTime() ?? 0;
            setWorkspaces(found.sort((a, b) => time(b) - time(a)));
            setInvites(invited);
        } catch (e) {
            setError(e.message);
        }
    }, []);
    React.useEffect(() => { load(); }, [load]);

    const attempt = (request: Promise<unknown>) => request
        .catch(e => SageUI.showSnackbar(e.message, { variant: "error" }));

    const practise = () => attempt(api("workspaces").put<{ id: string }>("practice", {})
        .then(({ id }) => navigate("workspace", id)));

    const tool = (label: string, icon: JSX.Element, shape: ShapeName, hover: ShapeName, tone: ShapeTone, run: () => void) =>
        <ButtonBase className="shape-hover" onClick={run} sx={{ width: { xs: "33%", md: "7.5rem" }, flexGrow: { xs: 1, md: 0 }, p: 1.5, gap: 1, borderRadius: "1.25rem", flexDirection: "column", "&:hover": { bgcolor: "action.hover" } }}>
            <Shape shape={shape} hover={hover} size={64} tone={tone}>{icon}</Shape>
            <Typography variant="body2" align="center">{label}</Typography>
        </ButtonBase>;

    return <Box sx={{ minHeight: "100vh", bgcolor: "background.default", color: "text.primary" }}>
        <AppHeader />
        <Container maxWidth="lg" sx={{ py: { xs: 3, md: 4 } }}>
            <Stack direction={{ xs: "column", md: "row" }} spacing={2} justifyContent="space-between" sx={{ mb: 4 }}>
                <Box>
                    <Typography variant="h2" sx={{ fontWeight: 300, fontSize: { xs: "2.25rem", md: "3.75rem" }, overflowWrap: "anywhere" }}>{t("workspaces:title", { user: SageUI.getUserRef() })}</Typography>
                    <Typography variant="h5">{t("workspaces:description")}</Typography>
                </Box>
                <Paper elevation={0} sx={{ display: "flex", alignSelf: { xs: "stretch", md: "flex-start" }, p: 0.5, borderRadius: "1.75rem" }}>
                    {can("workspaces.create") && tool(t("workspaces:tools.create"), <Add />, "cookie9", "sunny", "primary", () => setDialog("create"))}
                    {tool(t("workspaces:tools.discover"), <TravelExplore />, "clover", "flower", "tertiary", () => setDialog("discover"))}
                    {tool(t("workspaces:tools.settings"), <Settings />, "cookie6", "cookie12", "secondary", () => SageUI.openPreferences())}
                </Paper>
            </Stack>

            <Stack spacing={1} sx={{ mb: 3 }}>
                {!can("workspaces.create") && <Alert severity="info" action={<Button color="inherit" onClick={() => SageUI.openPreferences("profile")}>{t("workspaces:openAccount")}</Button>}>{t("workspaces:notApproved")}</Alert>}
                {error && <Alert severity="error">{error}</Alert>}
                {invites.map(invite => <Alert key={invite.inviteID} severity="info" icon={<WorkspaceIcon icon={invite.icon} size={32} />}
                    action={<>
                        <Button color="inherit" onClick={() => attempt(api("workspaces").delete("invite", { inviteID: invite.inviteID }).then(load))}>
                            {t("workspaces:invite.decline")}
                        </Button>
                        <Button color="inherit" onClick={() => attempt(api("workspaces").put<{ id: string }>("accept", { inviteID: invite.inviteID })
                            .then(({ id }) => navigate("workspace", id)))}>
                            {t("workspaces:invite.accept")}
                        </Button>
                    </>}>
                    {t("workspaces:invite.received", { user: plainName(invite.invitedBy), workspace: invite.name })}
                    {invite.blurb && ` ${invite.blurb}`}
                </Alert>)}
            </Stack>

            {!workspaces && !error && <Box sx={{ py: 6 }}><ShapeLoader size={72} label={t("workspaces:loading")} /></Box>}
            {workspaces?.length === 0 && <Paper elevation={0} sx={{ p: 5, textAlign: "center", borderRadius: "1.75rem" }}>
                <Shape shape="sunny" hover="flower" size={112} tone="tertiary" sx={{ mx: "auto", mb: 2 }}><School sx={{ fontSize: "3rem" }} /></Shape>
                <Typography variant="h5" gutterBottom>{t("workspaces:empty.title")}</Typography>
                <Typography sx={{ mb: 2 }}>{t("workspaces:empty.description")}</Typography>
                <Button variant="contained" startIcon={<School />} onClick={practise}>{t("workspaces:practice.open")}</Button>
            </Paper>}
            <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: "repeat(auto-fill, minmax(17rem, 1fr))" }}>
                {workspaces?.map(w => <WorkspaceCard key={w.sageWorkspaceID} workspace={w} />)}
            </Box>
        </Container>

        {dialog === "create" && <WorkspaceCreateDialog onClose={() => setDialog(null)} />}
        {dialog === "discover" && <DiscoverDialog onClose={() => setDialog(null)} />}
    </Box>;
}
