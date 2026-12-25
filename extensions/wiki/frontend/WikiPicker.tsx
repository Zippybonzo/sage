import * as React from "react";
import { useTranslation } from "react-i18next";
import { Box, Button, ButtonBase, Chip, InputBase, Stack, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { Add, CheckBox, CheckBoxOutlineBlank, CheckCircle, Close, IndeterminateCheckBox, Language, RemoveCircle, Search } from "@mui/icons-material";
import { service, wikiSupport, WorkspaceIcon } from "@sage/frontend";
import { Amount, amountOf, condense, groupWikis, matcher, ProjectKind, withoutWikis, withWikis } from "../groups";

type View = "projects" | "languages" | "wikis";

const ROWS = 60;
const CHIPS = 18;

const Logo = ({ kind, size }: { kind: ProjectKind, size: number }) => <WorkspaceIcon icon={{ type: "project", name: kind === "other" ? "meta" : kind }} size={size} />;

const pressed = (amount: Amount) => amount === "some" ? "mixed" : amount === "all";

const tint = (amount: Amount) => ({
    bgcolor: amount === "all" ? "m3.secondaryContainer" : "m3.surfaceContainerHigh",
    color: amount === "all" ? "m3.onSecondaryContainer" : "text.primary",
    "&.Mui-focusVisible": { outline: 2, outlineColor: "primary.main", outlineOffset: 2 },
});

const TICKS = { none: CheckBoxOutlineBlank, some: IndeterminateCheckBox, all: CheckBox };

const GRID = { display: "grid", gap: 1, gridTemplateColumns: "repeat(auto-fill, minmax(15rem, 1fr))" } as const;

function Row({ title, about, amount, count, onClick }: { title: string, about?: string, amount: Amount, count?: string, onClick: () => void }): JSX.Element {
    const Tick = TICKS[amount];
    return <ButtonBase role="checkbox" aria-checked={pressed(amount)} onClick={onClick} sx={{ ...tint(amount), justifyContent: "flex-start", textAlign: "left", borderRadius: "1rem", pl: 0.5, pr: 2, py: 0.5, gap: 0.5 }}>
        <Box aria-hidden sx={{ display: "grid", p: 1, color: amount === "none" ? "text.secondary" : "primary.main" }}><Tick fontSize="small" /></Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>{title}</Typography>
            {about && <Typography variant="caption" component="p" noWrap sx={{ opacity: 0.75 }}>{about}</Typography>}
        </Box>
        {count && <Typography variant="caption" sx={{ flexShrink: 0, fontVariantNumeric: "tabular-nums", opacity: 0.75 }}>{count}</Typography>}
    </ButtonBase>;
}

export default function WikiPicker({ value, onChange }: { value: string[], onChange: (wikis: string[]) => void }): JSX.Element {
    const { t } = useTranslation();
    const support = wikiSupport();
    const label = service("wikis").label;
    const groups = React.useMemo(() => groupWikis(support), [support]);
    const chosen = React.useMemo(() => new Set(value), [value]);
    const summary = React.useMemo(() => condense(value, groups), [value, groups]);
    const [view, setView] = React.useState<View>("projects");
    const [typed, setTyped] = React.useState("");
    const [rows, setRows] = React.useState(ROWS);
    const [allChips, setAllChips] = React.useState(false);
    React.useEffect(() => setRows(ROWS), [view, typed]);

    const toggle = (wikis: string[]) => onChange(amountOf(wikis, chosen) === "all" ? withoutWikis(value, wikis) : withWikis(value, wikis));
    const howMany = (wikis: string[]) => {
        const count = wikis.filter(id => chosen.has(id)).length;
        return count > 0 && count < wikis.length ? t("wiki:picker.some", { chosen: count, count: wikis.length }) : t("wiki:picker.count", { count: wikis.length });
    };
    const projectName = (kind: ProjectKind) => kind === "other" ? t("wiki:picker.other") : t(`ui:projects.${kind}`);

    const matches = matcher(typed);
    const languages = view === "languages" ? groups.languages.filter(l => matches([l.name, l.nameEN, l.code])) : [];
    const wikis = view === "wikis" ? groups.wikis.filter(id => matches([label(id), support[id].langNameEN, support[id].name, id, support[id].url])) : [];
    const total = view === "languages" ? languages.length : wikis.length;
    const results = view === "languages" ? languages.flatMap(l => l.wikis) : wikis;
    const missing = typed.trim() ? withoutWikis(results, value) : [];

    const chips = [
        ...summary.projects.map(p => ({ key: p.kind, icon: <Logo kind={p.kind} size={24} />, text: t("wiki:picker.allOf", { name: projectName(p.kind) }), wikis: p.wikis })),
        ...summary.languages.map(l => ({ key: l.code, icon: <Language />, text: t("wiki:picker.allIn", { name: l.nameEN }), wikis: groups.languages.find(g => g.code === l.code).wikis })),
        ...summary.wikis.map(id => ({ key: id, icon: undefined as JSX.Element, text: label(id), wikis: [id] })),
    ];
    const shownChips = allChips ? chips : chips.slice(0, CHIPS);

    return <Stack spacing={2.5}>
        <Box component="section" aria-label={t("wiki:picker.selected")}>
            <Box sx={{ display: "flex", alignItems: "center", minHeight: "2.5rem", mb: 0.5 }}>
                <Typography variant="subtitle1" component="h3" sx={{ flex: 1, fontWeight: 600 }}>
                    {t("wiki:picker.selected")}
                    <Typography component="span" color="text.secondary" sx={{ ml: 1, fontVariantNumeric: "tabular-nums" }}>{value.length}</Typography>
                </Typography>
                {value.length > 1 && <Button size="small" startIcon={<Close />} onClick={() => onChange([])}>{t("wiki:picker.clear")}</Button>}
            </Box>
            {value.length === 0 ? <Typography variant="body2" color="text.secondary">{t("wiki:settings.empty")}</Typography> : <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                {shownChips.map(chip => <Chip key={chip.key} icon={chip.icon} label={chip.text} onDelete={() => onChange(withoutWikis(value, chip.wikis))} />)}
                {chips.length > shownChips.length && <Chip variant="outlined" label={t("wiki:picker.more", { count: chips.length - shownChips.length })} onClick={() => setAllChips(true)} />}
            </Box>}
        </Box>

        <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1.5 }}>
            <ToggleButtonGroup exclusive size="small" value={view} aria-label={t("wiki:picker.by")} onChange={(_, next) => { if (next) setView(next); }}>
                {(["projects", "languages", "wikis"] as const).map(v => <ToggleButton key={v} value={v}>{t(`wiki:picker.views.${v}`)}</ToggleButton>)}
            </ToggleButtonGroup>
            {view !== "projects" && <Box sx={{ flex: "1 1 14rem", display: "flex", alignItems: "center", gap: 1, height: "2.75rem", px: 2, borderRadius: 9999, bgcolor: "m3.surfaceContainerHigh" }}>
                <Search fontSize="small" color="action" />
                <InputBase fullWidth value={typed} placeholder={t(`wiki:picker.search.${view}`)} onChange={e => setTyped(e.target.value)} inputProps={{ "aria-label": t(`wiki:picker.search.${view}`), maxLength: 80 }} />
            </Box>}
            {missing.length > 0 && <Button variant="contained" startIcon={<Add />} onClick={() => onChange(withWikis(value, missing))}>{t("wiki:picker.addResults", { count: missing.length })}</Button>}
        </Box>

        {view === "projects" && <Box sx={GRID}>
            {groups.projects.map(({ kind, wikis: all }) => {
                const amount = amountOf(all, chosen);
                return <ButtonBase key={kind} aria-pressed={pressed(amount)} onClick={() => toggle(all)} sx={{ ...tint(amount), justifyContent: "flex-start", textAlign: "left", gap: 1.5, p: 1.5, borderRadius: "1.25rem" }}>
                    <Logo kind={kind} size={44} />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography noWrap sx={{ fontWeight: 600 }}>{projectName(kind)}</Typography>
                        <Typography variant="body2" sx={{ opacity: 0.75, fontVariantNumeric: "tabular-nums" }}>{howMany(all)}</Typography>
                    </Box>
                    {amount === "all" ? <CheckCircle color="primary" /> : amount === "some" ? <RemoveCircle color="disabled" /> : <Add color="action" />}
                </ButtonBase>;
            })}
        </Box>}
        {view === "languages" && <Box sx={GRID}>
            {languages.slice(0, rows).map(l => <Row key={l.code} title={l.nameEN} about={l.name === l.nameEN ? l.code : l.name} amount={amountOf(l.wikis, chosen)} count={howMany(l.wikis)} onClick={() => toggle(l.wikis)} />)}
        </Box>}
        {view === "wikis" && <Box sx={GRID}>
            {wikis.slice(0, rows).map(id => <Row key={id} title={label(id)} about={support[id].url.replace("https://", "")} amount={chosen.has(id) ? "all" : "none"} onClick={() => toggle([id])} />)}
        </Box>}
        {view !== "projects" && total === 0 && <Typography color="text.secondary" align="center" sx={{ py: 3 }}>{t("wiki:picker.nothing", { text: typed.trim() })}</Typography>}
        {view !== "projects" && total > rows && <Button sx={{ alignSelf: "center" }} onClick={() => setRows(rows + ROWS * 2)}>{t("wiki:picker.showMore", { count: total - rows })}</Button>}
    </Stack>;
}
