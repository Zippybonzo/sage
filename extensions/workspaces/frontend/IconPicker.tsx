import * as React from "react";
import { useTranslation } from "react-i18next";
import { Box, Button, ButtonBase, Popover, Stack, Tooltip, Typography } from "@mui/material";
import { PROJECTS, SYMBOLS, WorkspaceIcon, WorkspaceIconSpec } from "@sage/frontend";

const COLOURS = ["#2e7d32", "#00796b", "#1565c0", "#5c6bc0", "#7b1fa2", "#c2185b", "#c62828", "#d84315", "#8d6e63", "#546e7a"];

export default function IconPicker(props: { value?: WorkspaceIconSpec, onChange: (icon: WorkspaceIconSpec) => void }): JSX.Element {
    const { t } = useTranslation();
    const { value, onChange } = props;
    const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
    const colour = value?.colour ?? COLOURS[0];

    const option = (icon: WorkspaceIconSpec, label: string) => {
        const selected = value?.type === icon.type && value.name === icon.name;
        return <Tooltip key={label} title={label}>
            <ButtonBase aria-label={label} aria-pressed={selected} onClick={() => onChange(icon)}
                sx={{ borderRadius: 1, outline: selected ? 3 : 0, outlineColor: "primary.main", outlineStyle: "solid" }}>
                <WorkspaceIcon icon={icon} size={40} />
            </ButtonBase>
        </Tooltip>;
    };

    return <>
        <Stack direction="row" spacing={2} alignItems="center">
            <WorkspaceIcon icon={value} size={64} />
            <Button variant="outlined" onClick={e => setAnchor(e.currentTarget)}>{t("workspaces:icon.choose")}</Button>
        </Stack>
        <Popover open={Boolean(anchor)} anchorEl={anchor} onClose={() => setAnchor(null)}
            anchorOrigin={{ vertical: "bottom", horizontal: "left" }}>
            <Stack spacing={1.5} sx={{ p: 2, width: "24rem" }}>
                <Typography variant="subtitle2">{t("workspaces:icon.projects")}</Typography>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                    {Object.keys(PROJECTS).map(name => option({ type: "project", name }, t(`ui:projects.${name}`)))}
                </Box>
                <Typography variant="subtitle2">{t("workspaces:icon.symbols")}</Typography>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                    {Object.keys(SYMBOLS).map(name => option({ type: "symbol", name, colour }, name))}
                </Box>
                {value?.type === "symbol" && <>
                    <Typography variant="subtitle2">{t("workspaces:icon.colour")}</Typography>
                    <Box sx={{ display: "flex", gap: 1 }}>
                        {COLOURS.map(c => <ButtonBase key={c} aria-label={c} onClick={() => onChange({ ...value, colour: c })} sx={{
                            width: 28, height: 28, borderRadius: "50%", bgcolor: c,
                            outline: c === colour ? 3 : 0, outlineColor: "text.primary", outlineStyle: "solid",
                        }} />)}
                    </Box>
                </>}
            </Stack>
        </Popover>
    </>;
}
