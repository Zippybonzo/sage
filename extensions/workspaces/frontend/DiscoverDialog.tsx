import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, LinearProgress, List, ListItem, ListItemAvatar, ListItemText, TextField, Typography } from "@mui/material";
import { api, findService, LocalisedButtons, navigate, SageUI, WorkspaceIcon, WorkspaceIconSpec } from "@sage/frontend";

interface Found {
    id: string;
    name: string;
    blurb: string;
    description: string;
    icon?: WorkspaceIconSpec;
    wikis: string[];
    members: number;
    joinable: boolean;
    joined: boolean;
}

export default function DiscoverDialog(props: { onClose: () => void }): JSX.Element {
    const { t } = useTranslation();
    const lB = LocalisedButtons();
    const [search, setSearch] = React.useState("");
    const [found, setFound] = React.useState<Found[] | null>(null);
    const [error, setError] = React.useState("");

    React.useEffect(() => {
        let stale = false;
        const timeout = setTimeout(() => api("workspaces").get<Found[]>("discover", { search })
            .then(f => { if (!stale) setFound(f); })
            .catch(e => { if (!stale) setError(e.message); }), search ? 300 : 0);
        return () => {
            stale = true;
            clearTimeout(timeout);
        };
    }, [search]);

    const join = (id: string) => api("workspaces").put("join", { workspaceID: id })
        .then(() => navigate("workspace", id))
        .catch(e => SageUI.showSnackbar(e.message, { variant: "error" }));

    return <Dialog open fullWidth maxWidth="md" onClose={props.onClose}>
        <DialogTitle>{t("workspaces:discover.title")}</DialogTitle>
        <DialogContent>
            <TextField autoFocus fullWidth margin="dense" label={t("workspaces:discover.search")} value={search}
                onChange={e => setSearch(e.target.value)} />
            {error && <Alert severity="error">{error}</Alert>}
            {!found && !error && <LinearProgress />}
            {found?.length === 0 && <Typography sx={{ py: 3 }} align="center" color="text.secondary">{t("workspaces:discover.none")}</Typography>}
            <List>
                {found?.map(w => <ListItem key={w.id} sx={{ pr: "9rem" }} secondaryAction={
                    w.joined ? <Button onClick={() => navigate("workspace", w.id)}>{lB.OPEN}</Button> :
                        w.joinable ? <Button variant="contained" onClick={() => join(w.id)}>{t("workspaces:discover.join")}</Button> :
                            <Typography variant="body2" color="text.secondary">{t("workspaces:discover.inviteOnly")}</Typography>
                }>
                    <ListItemAvatar sx={{ mr: 1 }}><WorkspaceIcon icon={w.icon} /></ListItemAvatar>
                    <ListItemText primary={w.name} secondaryTypographyProps={{ component: "div" }} secondary={<>
                        <div>{w.blurb || w.description}</div>
                        <div>{[
                            t("workspaces:memberCount", { count: w.members }),
                            ...w.wikis.slice(0, 3).map(id => findService("wikis")?.label(id) ?? id),
                            ...(w.wikis.length > 3 ? [t("workspaces:moreWikis", { count: w.wikis.length - 3 })] : []),
                        ].join(" · ")}</div>
                    </>} />
                </ListItem>)}
            </List>
        </DialogContent>
        <DialogActions><Button onClick={props.onClose}>{lB.CLOSE}</Button></DialogActions>
    </Dialog>;
}
