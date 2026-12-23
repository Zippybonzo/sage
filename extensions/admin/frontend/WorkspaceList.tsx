import * as React from "react";
import { useTranslation } from "react-i18next";
import { Box, Button, Chip, List, ListItem, ListItemAvatar, ListItemText, Stack } from "@mui/material";
import { findService, WorkspaceIcon, WorkspaceIconSpec } from "@sage/frontend";
import { dateTime, Empty, Filters, Loaded, Page, Pages, Panel, plainName, ReasonDialog, SearchBar } from "./parts";
import useAdmin, { admin } from "./useAdmin";

interface Listed {
    id: string;
    name: string;
    icon?: WorkspaceIconSpec;
    owner: string;
    wikis: string[];
    members: number;
    lastActive: string;
    isLocked: boolean;
    isPublic: boolean;
    isDeleted: boolean;
}

const FILTERS = ["active", "public", "locked", "deleted"];

export default function WorkspaceList(): JSX.Element {
    const { t } = useTranslation();
    const [search, setSearch] = React.useState("");
    const [filter, setFilter] = React.useState("active");
    const [page, setPage] = React.useState(0);
    const [asking, setAsking] = React.useState<{ workspace: Listed, change: "isLocked" | "isDeleted" } | null>(null);
    const { data, error, change } = useAdmin<Page<Listed>>("workspaces", { search, filter, page: String(page) });
    const set = (w: Listed, changes: Partial<Listed>, reason?: string) => change(admin.put("workspace", { workspaceID: w.id, changes, reason }));

    return <Stack spacing={2}>
        <SearchBar label={t("admin:workspaces.search")} value={search} onChange={v => { setSearch(v); setPage(0); }} />
        <Filters options={FILTERS.map(id => ({ id, label: t(`admin:workspaces.filter.${id}`) }))} value={filter} onChange={v => { setFilter(v); setPage(0); }} />
        <Panel><Loaded data={data} error={error}>{found => <>
            {found.rows.length === 0 ? <Empty text={t("admin:nothing")} /> : <List disablePadding>
                {found.rows.map(w => <ListItem key={w.id} disableGutters sx={{ gap: 1, flexWrap: "wrap" }}>
                    <ListItemAvatar><WorkspaceIcon icon={w.icon} size={44} /></ListItemAvatar>
                    <ListItemText sx={{ flex: "1 1 14rem" }}
                        primary={<Box sx={{ display: "flex", gap: 1, alignItems: "center", flexWrap: "wrap" }}>{w.name}
                            {w.isPublic && <Chip size="small" label={t("admin:workspaces.public")} />}
                            {w.isLocked && <Chip size="small" color="warning" label={t("admin:workspaces.locked")} />}
                        </Box>}
                        primaryTypographyProps={{ component: "div" }}
                        secondary={[
                            t("admin:workspaces.owner", { user: plainName(w.owner) }), t("admin:workspaces.members", { count: w.members }),
                            w.wikis.map(id => findService("wikis")?.label(id) ?? id).join(", "), t("admin:workspaces.lastActive", { date: dateTime(w.lastActive) }),
                        ].filter(Boolean).join(" · ")} />
                    {w.isDeleted ? <Button onClick={() => set(w, { isDeleted: false })}>{t("admin:workspaces.restore")}</Button> : <Box>
                        {w.isPublic && <Button size="small" onClick={() => set(w, { isPublic: false })}>{t("admin:workspaces.unlist")}</Button>}
                        {w.isLocked ? <Button size="small" onClick={() => set(w, { isLocked: false })}>{t("admin:workspaces.unlock")}</Button>
                            : <Button size="small" onClick={() => setAsking({ workspace: w, change: "isLocked" })}>{t("admin:workspaces.isLocked.do")}</Button>}
                        <Button size="small" color="error" onClick={() => setAsking({ workspace: w, change: "isDeleted" })}>{t("admin:workspaces.isDeleted.do")}</Button>
                    </Box>}
                </ListItem>)}
            </List>}
            <Pages page={page} data={found} onChange={setPage} />
        </>}</Loaded></Panel>
        {asking && <ReasonDialog title={t(`admin:workspaces.${asking.change}.ask`, { name: asking.workspace.name })} text={t(`admin:workspaces.${asking.change}.help`)}
            confirm={t(`admin:workspaces.${asking.change}.do`)} onConfirm={reason => set(asking.workspace, { [asking.change]: true }, reason)} onClose={() => setAsking(null)} />}
    </Stack>;
}
