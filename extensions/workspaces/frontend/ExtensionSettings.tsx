import * as React from "react";
import { useTranslation } from "react-i18next";
import { List, ListItem, ListItemText, Switch, Typography } from "@mui/material";
import { activeExtensions, api, SageUI, service, Workspace } from "@sage/frontend";
import { switchableExtensions, workspaceExtensions } from "../../../common/src/extensions/manifest";

export default function ExtensionSettings(): JSX.Element {
    const { t } = useTranslation();
    const { current } = service("workspaces");
    const { sageWorkspaceID, workspaceConfig } = current.useValue();
    const [busy, setBusy] = React.useState(false);

    const all = activeExtensions();
    const switchable = switchableExtensions(all);
    const on = workspaceExtensions(all, workspaceConfig);
    const shown = all.filter(e => switchable.has(e.id));
    const name = (id: string) => t(`${id}:extension.name`, { defaultValue: id });

    const save = async (id: string, enabled: boolean) => {
        setBusy(true);
        try {
            const saved = await api("workspaces").put<Pick<Workspace, "workspaceConfig">>("extension", { workspaceID: sageWorkspaceID, id, enabled });
            current.set({ ...current.get(), ...saved });
        } catch (e) {
            SageUI.showSnackbar(e.message, { variant: "error" });
        }
        setBusy(false);
    };

    if (shown.length === 0) return <Typography>{t("workspaces:extensions.none")}</Typography>;
    return <List disablePadding>
        {shown.map(({ id, requires = [] }) => {
            const missing = requires.filter(other => !on.has(other));
            return <ListItem key={id} disableGutters sx={{ pr: 8, pl: requires.some(other => switchable.has(other)) ? 3 : 0 }}
                secondaryAction={<Switch edge="end" inputProps={{ "aria-label": name(id) }} disabled={busy || missing.length > 0}
                    checked={on.has(id)} onChange={(_, enabled) => save(id, enabled)} />}>
                <ListItemText primary={name(id)} secondary={missing.length > 0
                    ? t("workspaces:extensions.needs", { names: missing.map(name).join(", ") })
                    : t(`${id}:extension.description`, { defaultValue: "" })} />
            </ListItem>;
        })}
    </List>;
}
