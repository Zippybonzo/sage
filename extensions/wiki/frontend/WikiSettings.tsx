import * as React from "react";
import { useTranslation } from "react-i18next";
import { Box, ButtonBase, Stack, Typography } from "@mui/material";
import { PlaylistAddCheck, Public } from "@mui/icons-material";
import { SageUI, service, Shape, ShapeName, wikiSupport } from "@sage/frontend";
import { EVERY_WIKI, isEvery } from "../../../common/src/wiki/scope";
import useDraft from "./useDraft";
import WikiPicker from "./WikiPicker";

function Scope(props: { icon: React.ReactNode, shape: ShapeName, title: string, about: string, chosen: boolean, onChoose: () => void }): JSX.Element {
    const { icon, shape, title, about, chosen, onChoose } = props;
    return <ButtonBase role="radio" aria-checked={chosen} className="shape-hover" onClick={onChoose} sx={{
        justifyContent: "flex-start", textAlign: "left", gap: 2, p: 2, borderRadius: "1.25rem",
        bgcolor: chosen ? "m3.secondaryContainer" : "m3.surfaceContainerHigh", color: chosen ? "m3.onSecondaryContainer" : "text.primary",
        "&:hover": { borderRadius: "1.75rem" }, "&.Mui-focusVisible": { outline: 2, outlineColor: "primary.main", outlineOffset: 2 },
    }}>
        <Shape shape={shape} hover="cookie12" size={48} tone={chosen ? "primary" : "neutral"} sx={chosen ? undefined : { bgcolor: "m3.surfaceContainerHighest" }}>{icon}</Shape>
        <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontWeight: 600 }}>{title}</Typography>
            <Typography variant="body2" sx={{ opacity: 0.8 }}>{about}</Typography>
        </Box>
    </ButtonBase>;
}

export default function WikiSettings(): JSX.Element {
    const { t } = useTranslation();
    const workspace = service("workspaces").current.useValue();
    const [wikis, setWikis] = useDraft(workspace.workspaceConfig.wikis ?? [], value => service("workspaces").setConfig("wikis", value)
        .catch(e => { SageUI.showSnackbar(e.message, { variant: "error" }); }));
    const [picking, setPicking] = React.useState(false);
    const before = React.useRef<string[]>([]);
    const every = isEvery(wikis) && !picking;
    const chosen = isEvery(wikis) ? [] : wikis;

    const chooseSome = () => {
        if (!every) return;
        setPicking(true);
        if (before.current.length > 0) setWikis(before.current);
    };
    const chooseEvery = () => {
        if (every) return;
        before.current = chosen;
        setPicking(false);
        setWikis([EVERY_WIKI]);
    };

    return <Stack spacing={3}>
        <Box role="radiogroup" aria-label={t("wiki:scope.label")} sx={{ display: "grid", gap: 1.5, gridTemplateColumns: "repeat(auto-fit, minmax(15rem, 1fr))" }}>
            <Scope icon={<PlaylistAddCheck />} shape="cookie6" title={t("wiki:scope.some")} about={t("wiki:scope.chosen", { count: every ? before.current.length : chosen.length })} chosen={!every} onChoose={chooseSome} />
            <Scope icon={<Public />} shape="sunny" title={t("wiki:scope.every")} about={t("wiki:scope.everyAbout", { count: Object.keys(wikiSupport()).length })} chosen={every} onChoose={chooseEvery} />
        </Box>
        {!every && <WikiPicker value={chosen} onChange={setWikis} />}
    </Stack>;
}
