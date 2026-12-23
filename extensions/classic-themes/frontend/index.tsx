import { bothModes, ExtensionContext, i18n } from "@sage/frontend";
import { SchemeMonochrome } from "@material/material-color-utilities";

export function activate(ctx: ExtensionContext): void {
    ctx.contribute("theme", {
        id: "teyora",
        label: () => i18n.t("classic-themes:teyora"),
        variants: bothModes(
            { seed: "#ffca28", fill: { main: "#ffca28", contrastText: "#000000" } },
            { seed: "#ffc107", fill: { main: "#ffc107", contrastText: "#000000" } },
        ),
    }, 10);
    ctx.contribute("theme", {
        id: "monotone",
        label: () => i18n.t("classic-themes:monotone"),
        variants: bothModes({ seed: "#000000", Scheme: SchemeMonochrome, fontFamily: "Times New Roman" }),
    }, 20);
    ctx.contribute("theme", {
        id: "redwarning",
        label: () => i18n.t("classic-themes:redwarning"),
        variants: bothModes({ seed: "#d32f2f", fill: { main: "#d32f2f", contrastText: "#ffffff" } }),
    }, 30);
}
