import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Box, Chip, Paper, Stack, Switch, Typography } from "@mui/material";
import { can, Shape, shapeFor } from "@sage/frontend";
import { Empty, Loaded, SearchBar } from "./parts";
import useAdmin, { admin } from "./useAdmin";

interface Listed {
    id: string;
    version: string;
    required?: boolean;
    requires?: string[];
    enabled: boolean;
    wanted: boolean;
}

export default function Extensions(): JSX.Element {
    const { t } = useTranslation();
    const { data, error, change } = useAdmin<Listed[]>("extensions");
    const [search, setSearch] = React.useState("");

    return <Stack spacing={2}>
        <Alert severity="info">{t("admin:extensions.info")}</Alert>
        <SearchBar label={t("admin:extensions.search")} value={search} onChange={setSearch} />
        <Loaded data={data} error={error}>{found => {
            const all = found.map(e => ({ ...e, name: t(`${e.id}:extension.name`, { defaultValue: e.id }), description: t(`${e.id}:extension.description`, { defaultValue: "" }) }));
            const names = Object.fromEntries(all.map(e => [e.id, e.name]));
            const shown = all.filter(e => `${e.name} ${e.description}`.toLowerCase().includes(search.trim().toLowerCase()));
            if (shown.length === 0) return <Empty text={t("admin:nothing")} />;
            return <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "repeat(auto-fill, minmax(19rem, 1fr))" }}>
                {shown.map(e => {
                    const needs = (e.requires ?? []).filter(id => !all.find(o => o.id === id)?.enabled).map(id => names[id] ?? id);
                    const neededBy = all.filter(o => o.enabled && o.requires?.includes(e.id)).map(o => o.name);
                    return <Paper key={e.id} elevation={0} className="shape-hover" sx={{ p: 2, borderRadius: "1.5rem", display: "flex", gap: 2, opacity: e.enabled ? 1 : 0.75 }}>
                        <Shape shape={shapeFor(e.id)} hover="cookie12" size={48} tone={e.enabled ? "primary" : "neutral"}>{e.name.charAt(0)}</Shape>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography sx={{ fontWeight: 600 }}>{e.name}</Typography>
                            <Typography variant="body2" color="text.secondary">{e.description}</Typography>
                            <Typography variant="caption" color={e.wanted && !e.enabled ? "error" : "text.secondary"} component="div" sx={{ mt: 0.5 }}>
                                {e.wanted && !e.enabled ? t("admin:extensions.blocked", { requires: needs.join(", ") })
                                    : neededBy.length > 0 && !e.required ? t("admin:extensions.neededBy", { names: neededBy.join(", ") }) : t("admin:extensions.version", { version: e.version })}
                            </Typography>
                        </Box>
                        {e.required ? <Chip size="small" label={t("admin:extensions.core")} />
                            : can("extensions.manage") ? <Switch checked={e.wanted} inputProps={{ "aria-label": e.name }}
                                onChange={(_, enabled) => change(admin.put("extension", { id: e.id, enabled }))} />
                                : <Chip size="small" label={t(e.enabled ? "admin:extensions.on" : "admin:extensions.off")} />}
                    </Paper>;
                })}
            </Box>;
        }}</Loaded>
    </Stack>;
}
