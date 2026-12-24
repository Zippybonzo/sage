import * as React from "react";
import { useTranslation } from "react-i18next";
import { Box, Button, Typography } from "@mui/material";
import { keyframes } from "@emotion/react";
import { SkipNext } from "@mui/icons-material";
import { ShapeLoader } from "@sage/frontend";
import { upcoming } from "./active";
import { seenStore } from "./handled";

const pop = keyframes({ from: { transform: "scale(0.6)", opacity: 0 } });
const STILL = { "@media (prefers-reduced-motion: reduce)": { animation: "none" } };

export default function CaughtUp({ onNext }: { onNext: () => void }): JSX.Element {
    const { t } = useTranslation();
    const found = upcoming.useValue();
    const seen = seenStore.useValue();
    const waiting = found.filter(e => !seen.has(e.id)).length;

    return <Box sx={{ height: "100%", overflowY: "auto", display: "flex", p: 3 }}>
        <Box sx={{ m: "auto", textAlign: "center" }}>
            <Box aria-hidden sx={{ width: 208, mx: "auto", mb: 4, animation: `${pop} 500ms cubic-bezier(0.42, 1.67, 0.21, 0.9)`, ...STILL }}>
                <ShapeLoader size={208} label={t("feeds:caughtUp.title")} />
            </Box>
            <Box role="status">
                <Typography variant="h4" component="h2">{t("feeds:caughtUp.title")}</Typography>
                <Typography color="text.secondary" sx={{ mt: 1 }}>
                    {waiting > 0 ? t("feeds:caughtUp.waiting", { count: waiting }) : t("feeds:caughtUp.text")}
                </Typography>
            </Box>
            {waiting > 0 && <Button variant="contained" size="large" startIcon={<SkipNext />} onClick={onNext} sx={{ mt: 3 }}>{t("feeds:nextEdit")}</Button>}
        </Box>
    </Box>;
}
