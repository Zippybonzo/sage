import * as React from "react";
import { contributionsTo, PatrolAction, Subject } from "@sage/frontend";
import { useWorkspaceHotkeys } from "./preferences";

export type Hotkeys = Record<string, string>;

export function keysOf(event: KeyboardEvent | React.KeyboardEvent): string | null {
    if (["Shift", "Control", "Alt", "Meta", "Dead", "AltGraph"].includes(event.key)) return null;
    return [
        event.ctrlKey && "ctrl", event.altKey && "alt", event.metaKey && "meta", event.shiftKey && "shift",
        event.key === " " ? "space" : event.key.toLowerCase(),
    ].filter(Boolean).join("+");
}

export const hotkeysOf = (action: PatrolAction, custom: Hotkeys): string[] =>
    (custom[action.id] ?? action.hotkey ?? "").split(" ").filter(Boolean);

const NAMES: Record<string, string> = { arrowleft: "←", arrowright: "→", arrowup: "↑", arrowdown: "↓", escape: "esc" };

export const hotkeyLabel = (action: PatrolAction, custom: Hotkeys): string =>
    hotkeysOf(action, custom).map(keys => keys.replace(/(arrow\w+|escape)$/, name => NAMES[name] ?? name)).join(" / ");

function isTyping(target: EventTarget | null): boolean {
    return target instanceof HTMLElement && (target.isContentEditable || Boolean(target.closest("input, textarea, select, [role=listbox], [role=menu]")));
}

let clicked = false;
window.addEventListener("pointerdown", () => { clicked = true; }, true);
window.addEventListener("keydown", e => { if (e.key === "Tab" || e.key.startsWith("Arrow")) clicked = false; }, true);

const pressesControl = (event: KeyboardEvent): boolean => !clicked && [" ", "Enter"].includes(event.key) && event.target instanceof HTMLElement
    && event.target.matches("a, button, summary, [role=button], [role=tab], [tabindex]");

const IN_FRONT = "[role=dialog], .MuiModal-root:not(.MuiModal-hidden)";

export function useHotkeys(subject: Subject | undefined, rights: ReadonlySet<string> | null): void {
    const custom = useWorkspaceHotkeys();
    React.useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.repeat || event.defaultPrevented || isTyping(event.target) || pressesControl(event) || document.querySelector(IN_FRONT)) return;
            const keys = keysOf(event);
            const action = keys && contributionsTo("patrol.action").find(a => hotkeysOf(a, custom).includes(keys) && a.visible(subject, rights));
            if (!action) return;
            event.preventDefault();
            if (event.target instanceof HTMLElement) event.target.blur();
            action.run(subject, rights);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [subject, rights, custom]);
}
