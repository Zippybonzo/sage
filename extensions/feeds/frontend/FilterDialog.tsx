import * as React from "react";
import { useTranslation } from "react-i18next";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from "@mui/material";
import { FeedFilters, LocalisedButtons } from "@sage/frontend";
import FilterForm from "./FilterForm";

interface FilterDialogProps {
    title: string;
    wikis: string[];
    edits: boolean;
    value: FeedFilters;
    isOwn: boolean;
    onSave: (filters: FeedFilters | null) => void;
    onClose: () => void;
}

export default function FilterDialog(props: FilterDialogProps): JSX.Element {
    const { t } = useTranslation();
    const lB = LocalisedButtons();
    const [filters, setFilters] = React.useState(props.value);
    return <Dialog open fullWidth maxWidth="sm" onClose={props.onClose}>
        <DialogTitle>{props.title}</DialogTitle>
        <DialogContent>
            <Typography sx={{ mb: 2 }}>{t("feeds:filters.mineHelp")}</Typography>
            <FilterForm wikis={props.wikis} edits={props.edits} value={filters} onChange={setFilters} />
        </DialogContent>
        <DialogActions>
            {props.isOwn && <Button sx={{ mr: "auto" }} onClick={() => props.onSave(null)}>{t("feeds:filters.useWorkspace")}</Button>}
            <Button onClick={props.onClose}>{lB.CANCEL}</Button>
            <Button variant="contained" onClick={() => props.onSave(filters)}>{lB.SAVE}</Button>
        </DialogActions>
    </Dialog>;
}
