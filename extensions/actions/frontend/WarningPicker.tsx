import * as React from "react";
import { useTranslation } from "react-i18next";
import { Box, Button, ButtonBase, Dialog, DialogActions, DialogContent, DialogTitle, TextField, Typography } from "@mui/material";
import { LocalisedButtons } from "@sage/frontend";
import { WarningInfo, WARNINGS } from "../enwiki/warnings";

const GROUPS = ["common", "content", "promotion", "conduct", "process", "other", "singles", "notices"] as const;

export default function WarningPicker(props: { selected: WarningInfo, onClose: () => void, onSelect: (warning: WarningInfo) => void }): JSX.Element {
    const { t } = useTranslation();
    const lB = LocalisedButtons();
    const [search, setSearch] = React.useState("");
    const [selected, setSelected] = React.useState(props.selected);
    const words = search.toLowerCase().split(/\s+/).filter(Boolean);
    const found = WARNINGS.filter(w => {
        const text = `${t(`actions:warnings.${w.id}`)} uw-${w.id}`.toLowerCase();
        return words.every(word => text.includes(word));
    });

    return <Dialog open fullWidth maxWidth="md" onClose={props.onClose} PaperProps={{ sx: { height: "80vh" } }}>
        <DialogTitle>{t("actions:picker.title")}</DialogTitle>
        <Box sx={{ px: 3, pb: 1 }}>
            <TextField autoFocus fullWidth label={t("actions:picker.search")} value={search} onChange={e => setSearch(e.target.value)}
                onKeyDown={e => {
                    if (e.key !== "Enter") return;
                    e.preventDefault();

                    const choice = words.length > 0 ? found[0] : selected;
                    if (choice) props.onSelect(choice);
                }} />
        </Box>
        <DialogContent dividers>
            {found.length === 0 && <Typography>{t("actions:picker.none")}</Typography>}
            {GROUPS.map(group => {
                const warnings = found.filter(w => w.group === group);
                return warnings.length > 0 && <Box key={group} component="section" sx={{ mb: 3 }}>
                    <Typography variant="subtitle1" component="h3" sx={{ fontWeight: "bold", borderBottom: 1, borderColor: "divider", mb: 1 }}>
                        {t(`actions:picker.groups.${group}`)}
                    </Typography>
                    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1 }}>
                        {warnings.map(w => <ButtonBase key={w.id} aria-pressed={w === selected}
                            onClick={() => setSelected(w)} onDoubleClick={() => props.onSelect(w)}
                            sx={{
                                display: "block", textAlign: "left", p: 1.5, border: 1, borderRadius: 2,
                                borderColor: w === selected ? "primary.main" : "divider", bgcolor: w === selected ? "action.selected" : undefined,
                            }}>
                            <Typography sx={{ fontWeight: "medium" }}>{t(`actions:warnings.${w.id}`)}</Typography>
                            <Typography variant="body2" color="text.secondary">{`{{uw-${w.id}}}`}</Typography>
                            <Typography variant="body2">{w.levels.map(l => t(`actions:levelNames.${l || "notice"}`)).join(", ")}</Typography>
                        </ButtonBase>)}
                    </Box>
                </Box>;
            })}
        </DialogContent>
        <DialogActions>
            <Button onClick={props.onClose}>{lB.CANCEL}</Button>
            <Button variant="contained" onClick={() => props.onSelect(selected)}>{t("actions:picker.select")}</Button>
        </DialogActions>
    </Dialog>;
}
