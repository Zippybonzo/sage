import * as React from "react";
import { Box, useTheme } from "@mui/material";
import type { SxProps, Theme } from "@mui/material/styles";
import { keyframes } from "@emotion/react";

const POINTS = 120;

const wave = (lobes: number, depth: number, turn = 0) => (a: number) => 1 - depth + depth * Math.cos(lobes * a + turn);
const superellipse = (n: number, turn = 0) => (a: number) => (Math.abs(Math.cos(a + turn)) ** n + Math.abs(Math.sin(a + turn)) ** n) ** (-1 / n);

const OUTLINES = {
    circle: () => 1,
    square: superellipse(5),
    diamond: (a: number) => superellipse(5, Math.PI / 4)(a) * 0.8,
    cookie4: wave(4, 0.1, Math.PI),
    cookie6: wave(6, 0.065),
    cookie9: wave(9, 0.045),
    cookie12: wave(12, 0.035),
    clover: (a: number) => 0.62 + 0.38 * Math.sqrt(Math.abs(Math.sin(2 * a))),
    flower: (a: number) => 0.74 + 0.26 * Math.sqrt(Math.abs(Math.cos(4 * a))),
    sunny: (a: number) => 0.84 + 0.16 * Math.asin(Math.cos(8 * a)) / (Math.PI / 2),
};

export type ShapeName = keyof typeof OUTLINES;

export const SHAPES = Object.fromEntries(Object.entries(OUTLINES).map(([name, radius]) => {
    const points = Array.from({ length: POINTS }, (_, i) => {
        const a = i / POINTS * 2 * Math.PI;
        const at = (part: number) => `${Math.min(100, Math.max(0, 50 + 50 * radius(a) * part)).toFixed(2)}%`;
        return `${at(Math.cos(a))} ${at(Math.sin(a))}`;
    });
    return [name, `polygon(${points.join(",")})`];
})) as Record<ShapeName, string>;

const FAMILY: ShapeName[] = ["cookie4", "cookie6", "cookie9", "cookie12", "clover", "flower", "sunny", "diamond"];
export const shapeFor = (text: string): ShapeName => FAMILY[[...text].reduce((sum, c) => (sum * 31 + c.codePointAt(0)) >>> 0, 7) % FAMILY.length];

export type ShapeTone = "primary" | "secondary" | "tertiary" | "neutral";

interface ShapeProps {
    shape: ShapeName;
    hover?: ShapeName;
    size: number | string;
    tone?: ShapeTone;
    children?: React.ReactNode;
    sx?: SxProps<Theme>;
}

export default function Shape({ shape, hover, size, tone = "primary", children, sx }: ShapeProps): JSX.Element {
    const { m3 } = useTheme().palette;
    const colours = {
        primary: [m3.primaryContainer, m3.onPrimaryContainer],
        secondary: [m3.secondaryContainer, m3.onSecondaryContainer],
        tertiary: [m3.tertiaryContainer, m3.onTertiaryContainer],
        neutral: [m3.surfaceContainerHigh, m3.onSurface],
    }[tone];
    return <Box sx={[{
        width: size, height: size, flexShrink: 0, display: "grid", placeItems: "center", clipPath: SHAPES[shape], bgcolor: colours[0], color: colours[1],
        transition: "clip-path 450ms cubic-bezier(0.42, 1.67, 0.21, 0.9)",
        ...(hover && { "&:hover, .shape-hover:hover &, .shape-hover:focus-visible &": { clipPath: SHAPES[hover] } }),
    }, ...(Array.isArray(sx) ? sx : [sx])]}>{children}</Box>;
}

const LOADING: ShapeName[] = ["cookie9", "sunny", "cookie4", "clover", "diamond", "flower"];
const EASING = "cubic-bezier(0.4, 0, 0.2, 1)";
const looped = [...LOADING, LOADING[0]];
const at = (i: number) => `${(i / LOADING.length * 100).toFixed(2)}%`;
const morph = keyframes(Object.fromEntries(looped.map((name, i) => [at(i), { clipPath: SHAPES[name] }])));
const turn = keyframes(Object.fromEntries(looped.map((_, i) => [at(i), { transform: `rotate(${i * 60}deg)` }])));

export function ShapeLoader({ size = 56, label, slow }: { size?: number, label: string, slow?: boolean }): JSX.Element {
    const timing = `${slow ? 30 : 4}s ${EASING} infinite`;
    const calm = { "@media (prefers-reduced-motion: reduce)": { animationDuration: "60s" } };
    return <Box role="progressbar" aria-label={label} sx={{ width: size, height: size, mx: "auto", animation: `${turn} ${timing}`, ...calm }}>
        <Box sx={{ width: "100%", height: "100%", bgcolor: "primary.main", clipPath: SHAPES.cookie9, animation: `${morph} ${timing}`, ...calm }} />
    </Box>;
}
