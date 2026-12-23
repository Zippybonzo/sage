import * as React from "react";
import { useTranslation } from "react-i18next";
import { Box, Chip, List, ListItemAvatar, ListItemButton, ListItemText, Stack } from "@mui/material";
import { ChevronRight } from "@mui/icons-material";
import { ProfilePicture } from "@sage/frontend";
import { dateTime, Empty, Filters, Loaded, Page, Pages, Panel, plainName, SearchBar } from "./parts";
import useAdmin from "./useAdmin";
import UserPage from "./UserPage";

export interface AdminUser {
    userID: string;
    username: string;
    lastOnline: string;
    creationDate: string;
    isApproved: boolean;
    isVerified: boolean;
    isAdmin: boolean;
    isOverlord: boolean;
    isSuspended: boolean;
    isLocked: boolean;
}

const FILTERS = ["all", "waiting", "staff", "suspended", "locked"];

export function StatusChips({ user }: { user: AdminUser }): JSX.Element {
    const { t } = useTranslation();
    const chips = [
        user.isSuspended && { id: "isSuspended", color: "error" as const },
        user.isLocked && { id: "isLocked", color: "warning" as const },
        user.isOverlord && { id: "isOverlord", color: "primary" as const },
        user.isAdmin && { id: "isAdmin", color: "primary" as const },
        user.isApproved && { id: "isApproved", color: "success" as const },
        user.isVerified && { id: "isVerified", color: "default" as const },
    ].filter(Boolean);
    return <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
        {chips.map(c => <Chip key={c.id} size="small" color={c.color} label={t(`admin:flags.${c.id}.name`)} />)}
    </Box>;
}

export default function Users({ filter: first = "all" }: { filter?: string }): JSX.Element {
    const { t } = useTranslation();
    const [search, setSearch] = React.useState("");
    const [filter, setFilter] = React.useState(first);
    const [page, setPage] = React.useState(0);
    const [open, setOpen] = React.useState<string | null>(null);
    const { data, error } = useAdmin<Page<AdminUser>>("users", { search, filter, page: String(page) });

    if (open) return <UserPage userID={open} onBack={() => setOpen(null)} />;
    return <Stack spacing={2}>
        <SearchBar label={t("admin:users.search")} value={search} onChange={v => { setSearch(v); setPage(0); }} />
        <Filters options={FILTERS.map(id => ({ id, label: t(`admin:users.filter.${id}`) }))} value={filter} onChange={v => { setFilter(v); setPage(0); }} />
        <Panel><Loaded data={data} error={error}>{found => <>
            {found.rows.length === 0 ? <Empty text={t("admin:nothing")} /> : <List disablePadding>
                {found.rows.map(user => <ListItemButton key={user.userID} onClick={() => setOpen(user.userID)}>
                    <ListItemAvatar><ProfilePicture username={user.username} size={40} /></ListItemAvatar>
                    <Box sx={{ flex: 1, minWidth: 0, display: { md: "flex" }, alignItems: "center" }}>
                        <ListItemText primary={plainName(user.username)} secondary={t("admin:users.lastOnline", { date: dateTime(user.lastOnline) })} sx={{ overflowWrap: "anywhere" }} />
                        <StatusChips user={user} />
                    </Box>
                    <ChevronRight color="action" sx={{ ml: 1 }} />
                </ListItemButton>)}
            </List>}
            <Pages page={page} data={found} onChange={setPage} />
        </>}</Loaded></Panel>
    </Stack>;
}
