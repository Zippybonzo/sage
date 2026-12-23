import * as React from "react";
import { useTranslation } from "react-i18next";
import { Box, Button, Dialog, DialogActions, DialogContent, Typography } from "@mui/material";
import { Bedtime, SelfImprovement } from "@mui/icons-material";
import { navigate, SageUI, Shape, ShapeLoader } from "@sage/frontend";
import { due, MINUTE, passLimit, snooze, startBreak, startOver, tick } from "../usage";
import { duration, intervalOf, reload, settings, update, usage } from "./store";

let lastInput = 0;
for (const type of ["pointermove", "pointerdown", "keydown", "wheel", "scroll"])
    window.addEventListener(type, () => { lastInput = Date.now(); }, { capture: true, passive: true });

const isBusy = () => Boolean(document.hidden || document.querySelector("[role=dialog]") || document.activeElement?.closest("input, textarea, [contenteditable=true]"));

function BreakTimer({ until }: { until: number }): JSX.Element {
    const { t } = useTranslation();
    const [now, setNow] = React.useState(Date.now());
    React.useEffect(() => {
        const interval = setInterval(() => setNow(Date.now()), 500);
        return () => clearInterval(interval);
    }, []);
    const left = Math.max(0, Math.ceil((until - now) / 1000));
    React.useEffect(() => {
        if (left > 0) return;
        update(startOver);
        if (Date.now() - until < MINUTE) SageUI.showSnackbar(t("wellbeing:timer.done"), { variant: "success" });
    }, [left]);

    return <Dialog open fullScreen aria-labelledby="break-title" PaperProps={{ sx: { bgcolor: "background.default", backgroundImage: "none" } }}>
        <Box sx={{ m: "auto", p: 3, textAlign: "center" }}>
            <Box sx={{ display: "grid", placeItems: "center", mb: 4, "& > *": { gridArea: "1 / 1" } }}>
                <ShapeLoader size={280} slow label={t("wellbeing:timer.title")} />
                <Typography role="timer" sx={{ zIndex: 1, fontSize: "3.5rem", fontWeight: 600, color: "primary.contrastText", fontVariantNumeric: "tabular-nums" }}>
                    {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
                </Typography>
            </Box>
            <Typography id="break-title" variant="h3" component="h2" sx={{ mb: 4 }}>{t("wellbeing:timer.title")}</Typography>
            <Button onClick={() => update(startOver)}>{t("wellbeing:timer.end")}</Button>
        </Box>
    </Dialog>;
}

export default function Reminders(): JSX.Element | null {
    const { t } = useTranslation();
    const { asking, breakUntil, stretch, today } = usage.useValue();

    React.useEffect(() => {
        reload();
        lastInput = Date.now();
        const interval = setInterval(() => {
            update(u => tick(u, Date.now(), lastInput));
            const { interval: every, limit, gentle, sound, length } = settings();
            const reminder = due(usage.get(), intervalOf(every), limit);
            if (!reminder || isBusy()) return;
            if (sound) SageUI.playSound("dong");
            if (!gentle) return update(u => ({ ...u, asking: reminder }));

            const { stretch: active, today: total } = usage.get();
            update(reminder === "limit" ? passLimit : startOver);
            SageUI.showSnackbar(reminder === "limit" ? t("wellbeing:limit.text", { time: duration(total) }) : t("wellbeing:break.text", { time: duration(active) }), {
                variant: "info",
                autoHideDuration: 15000,
                action: reminder === "break" && <Button color="inherit" onClick={() => update(u => startBreak(u, Date.now(), length))}>{t("wellbeing:break.start", { time: duration(length) })}</Button>,
            });
        }, 5000);
        return () => clearInterval(interval);
    }, []);

    if (breakUntil) return <BreakTimer until={breakUntil} />;
    if (!asking) return null;
    const isLimit = asking === "limit";
    const { interval, length } = settings();
    const later = () => update(isLimit ? passLimit : u => snooze(u, intervalOf(interval)));

    return <Dialog open maxWidth="xs" fullWidth aria-labelledby="reminder-title" onClose={(_, reason) => { if (reason === "escapeKeyDown") later(); }}>
        <DialogContent sx={{ textAlign: "center", pt: 4 }}>
            <Shape shape={isLimit ? "clover" : "sunny"} size={112} tone="tertiary" sx={{ mx: "auto", mb: 2 }}>
                {isLimit ? <Bedtime sx={{ fontSize: "3rem" }} /> : <SelfImprovement sx={{ fontSize: "3rem" }} />}
            </Shape>
            <Typography id="reminder-title" variant="h5" component="h2" gutterBottom>{t(`wellbeing:${asking}.title`)}</Typography>
            <Typography color="text.secondary">{t(`wellbeing:${asking}.text`, { time: duration(isLimit ? today : stretch) })}</Typography>
        </DialogContent>
        <DialogActions sx={{ justifyContent: "center", flexWrap: "wrap", gap: 1, pb: 3 }}>
            {isLimit ? <>
                <Button onClick={later}>{t("wellbeing:limit.continue")}</Button>
                <Button variant="contained" onClick={() => { later(); navigate(""); }}>{t("wellbeing:limit.finish")}</Button>
            </> : <>
                <Button onClick={() => update(startOver)}>{t("wellbeing:break.skip")}</Button>
                <Button onClick={later}>{t("wellbeing:break.later")}</Button>
                <Button variant="contained" onClick={() => update(u => startBreak(u, Date.now(), length))}>{t("wellbeing:break.start", { time: duration(length) })}</Button>
            </>}
        </DialogActions>
    </Dialog>;
}
