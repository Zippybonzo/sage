import * as React from "react";
import { useTranslation } from "react-i18next";
import { Autocomplete, Box, FormControlLabel, MenuItem, Slider, Stack, Switch, TextField, Typography } from "@mui/material";
import { can, contributionsTo, FeedFilters, service } from "@sage/frontend";

interface FilterFormProps {
    wikis: string[];
    edits: boolean;
    value: FeedFilters;
    onChange: (filters: FeedFilters) => void;
}

export default function FilterForm({ wikis, edits, value, onChange }: FilterFormProps): JSX.Element {
    const { t, i18n } = useTranslation();
    const namespaces = service("wikis").useNamespaces();
    const set = (changes: Partial<FeedFilters>) => onChange({ ...value, ...changes });
    const hasRisk = contributionsTo("feed.enricher").some(e => e.provides === "risk" && can(e.permission));

    const names: Record<number, string> = {};
    for (const wiki of wikis)
        for (const [id, ns] of Object.entries(namespaces[wiki] ?? {})) if (Number(id) >= 0) names[Number(id)] ??= ns.title;
    const nameOf = (id: number) => names[id] ?? String(id);

    const toggle = (key: "bots" | "minor" | "ignoreTrusted" | "hideHandled" | "hideViewed") => <FormControlLabel label={t(`feeds:filters.${key}`)}
        control={<Switch checked={value[key]} onChange={e => set({ [key]: e.target.checked })} />} />;
    const number = (key: "maxEditCount" | "maxAccountDays" | "minSize") => <TextField type="number" label={t(`feeds:filters.${key}`)}
        value={value[key] || ""} placeholder={t("feeds:filters.any")} InputLabelProps={{ shrink: true }} inputProps={{ min: 0 }}
        onChange={e => {
            const typed = e.target.value === "" ? null : Math.max(0, Number(e.target.value));
            set({ [key]: typed || (key === "minSize" ? 0 : null) });
        }} />;
    const words = (key: "keywords" | "ignoreUsers") => <Autocomplete multiple freeSolo options={[]} value={value[key]} autoSelect
        onChange={(_, list) => set({ [key]: list as string[] })}
        renderInput={params => <TextField {...params} label={t(`feeds:filters.${key}`)} />} />;
    const pick = <K extends "users" | "pages">(key: K, options: FeedFilters[K][]) => <TextField select label={t(`feeds:filters.${key}.label`)}
        value={value[key]} onChange={e => set({ [key]: e.target.value } as Partial<FeedFilters>)}>
        {options.map(o => <MenuItem key={o} value={o}>{t(`feeds:filters.${key}.${o}`)}</MenuItem>)}
    </TextField>;

    return <Stack spacing={2}>
        <Typography variant="subtitle2">{t("feeds:filters.who")}</Typography>
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "repeat(3, 1fr)" }}>
            {pick("users", ["all", "registered", "unregistered"])}
            {number("maxEditCount")}
            {number("maxAccountDays")}
        </Box>
        {toggle("ignoreTrusted")}
        {words("ignoreUsers")}

        <Typography variant="subtitle2">{t("feeds:filters.what")}</Typography>
        <Autocomplete multiple disableCloseOnSelect options={Object.keys(names).map(Number).sort((a, b) => a - b)} value={value.namespaces}
            getOptionLabel={nameOf} onChange={(_, list) => set({ namespaces: list as number[] })}
            renderInput={params => <TextField {...params} label={t("feeds:filters.namespaces")} placeholder={value.namespaces.length ? "" : t("feeds:filters.all")} InputLabelProps={{ shrink: true }} />} />
        {edits && <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "1fr 1fr" }}>
            {pick("pages", ["all", "new", "existing"])}
            {number("minSize")}
        </Box>}
        {words("keywords")}
        {edits && (hasRisk || value.minRisk) && <Box>
            <Typography id="min-risk" gutterBottom>
                {value.minRisk ? t("feeds:filters.minRisk", { risk: (value.minRisk / 100).toLocaleString(i18n.language, { style: "percent" }) }) : t("feeds:filters.anyRisk")}
            </Typography>
            <Slider aria-labelledby="min-risk" value={value.minRisk ?? 0} step={5} min={0} max={95} onChange={(_, v) => set({ minRisk: (v as number) || null })} />
            <Typography variant="caption" color="text.secondary">{t(hasRisk ? "feeds:filters.riskHelp" : "feeds:filters.riskOff")}</Typography>
        </Box>}
        <Box sx={{ display: "flex", flexWrap: "wrap" }}>{edits && toggle("minor")}{toggle("bots")}{edits && toggle("hideHandled")}{toggle("hideViewed")}</Box>
    </Stack>;
}
