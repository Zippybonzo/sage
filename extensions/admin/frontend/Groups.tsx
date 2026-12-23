import * as React from "react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { Alert, Box, Button, List, ListItem, ListItemButton, ListItemText, Stack, Switch, TextField, Typography } from "@mui/material";
import { Check } from "@mui/icons-material";
import { can, LocalisedButtons, SageUI, Shape, shapeFor } from "@sage/frontend";
import { Loaded, Panel, SearchBar } from "./parts";
import useAdmin, { admin } from "./useAdmin";

export interface Group {
    id: string;
    name: string;
    description: string;
    builtin: boolean;
    permissions: string[];
}

interface Data { groups: Group[], permissions: { id: string, extension: string }[] }

export const groupText = (t: TFunction, g: Group) => g.builtin ? { name: t(`admin:builtin.${g.id}.name`), description: t(`admin:builtin.${g.id}.description`) } : g;

export default function Groups(): JSX.Element {
    const { t } = useTranslation();
    const { data, error, change } = useAdmin<Data>("groups");
    const [chosen, setChosen] = React.useState("");
    const [search, setSearch] = React.useState("");
    const [name, setName] = React.useState("");
    const editable = can("groups.manage");

    const remove = async (group: Group) => {
        const lB = LocalisedButtons();
        const answer = await SageUI.showAlertBox(t("admin:groups.deleteConfirm"), t("admin:groups.delete", { name: group.name }), [lB.CANCEL, lB.YES]);
        if (answer === lB.YES && await change(admin.delete("group", { groupID: group.id }))) setChosen("");
    };
    const create = async (e: React.FormEvent) => {
        e.preventDefault();
        if (await change(admin.put("group", { name: name.trim(), description: "" }))) setName("");
    };

    return <Loaded data={data} error={error}>{found => {
        const groups = found.groups.map(g => ({ ...g, ...groupText(t, g) }));
        const permissions = found.permissions.map(p => ({ id: p.id, extension: p.extension, description: t(`${p.extension}:extension.permissions.${p.id}`, { defaultValue: p.id }) }));
        const group = groups.find(g => g.id === chosen) ?? groups[0];
        const wanted = permissions.filter(p => `${p.id} ${p.description}`.toLowerCase().includes(search.trim().toLowerCase()));
        const areas = [...new Set(wanted.map(p => p.extension))].sort();
        return <Stack spacing={2}>
            <Alert severity="info">{t("admin:groups.info")}</Alert>
            <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", md: "17rem 1fr" }, alignItems: "start" }}>
                <Panel>
                    <List disablePadding>
                        {groups.map(g => <ListItemButton key={g.id} className="shape-hover" selected={g === group} onClick={() => setChosen(g.id)} sx={{ gap: 1.5, mx: 0, px: 1 }}>
                            <Shape shape={shapeFor(g.id)} hover="circle" size={36} tone="tertiary">{g.name.charAt(0).toUpperCase()}</Shape>
                            <ListItemText primary={g.name} secondary={t("admin:groups.count", { count: g.permissions.length })} />
                        </ListItemButton>)}
                    </List>
                    {editable && <Stack component="form" direction="row" spacing={1} sx={{ mt: 1.5 }} onSubmit={create}>
                        <TextField size="small" label={t("admin:groups.name")} value={name} inputProps={{ maxLength: 32 }} onChange={e => setName(e.target.value)} />
                        <Button type="submit" disabled={!name.trim()}>{t("admin:groups.create")}</Button>
                    </Stack>}
                </Panel>
                <Panel title={group.name} action={!group.builtin && editable && group.permissions.every(can) &&
                    <Button color="error" onClick={() => remove(group)}>{t("admin:groups.deleteShort")}</Button>}>
                    {group.description && <Typography color="text.secondary" sx={{ mb: 1.5 }}>{group.description}</Typography>}
                    <SearchBar label={t("admin:groups.search")} value={search} onChange={setSearch} />
                    {areas.map(area => <Box key={area} sx={{ mt: 2 }}>
                        <Typography variant="subtitle2" component="h3" color="text.secondary">{t(`${area}:extension.name`, { defaultValue: area })}</Typography>
                        <List dense disablePadding>
                            {wanted.filter(p => p.extension === area).map(p => {
                                const has = group.permissions.includes(p.id);
                                return <ListItem key={p.id} disableGutters secondaryAction={editable && can(p.id)
                                    ? <Switch edge="end" checked={has} inputProps={{ "aria-label": p.description }}
                                        onChange={(_, granted) => change(admin.put("permission", { groupID: group.id, permission: p.id, granted }))} />
                                    : has && <Check titleAccess={t("admin:groups.has")} />}>
                                    <ListItemText primary={p.description} secondary={p.id} />
                                </ListItem>;
                            })}
                        </List>
                    </Box>)}
                </Panel>
            </Box>
        </Stack>;
    }}</Loaded>;
}
