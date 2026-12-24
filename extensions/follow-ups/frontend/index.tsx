import * as React from "react";
import { Button } from "@mui/material";
import { createStore, currentUser, ExtensionContext, i18n, SageUI, service, Subject } from "@sage/frontend";
import { current, follow, News, Watch } from "../watch";
import { listen } from "./listen";

const added = createStore(0);

const key = () => `sageFollowUps:${currentUser().userID}`;

function read(): Watch[] {
    try {
        return current(JSON.parse(localStorage.getItem(key()) ?? "[]"), Date.now());
    } catch {
        return [];
    }
}

const write = (watches: Watch[]) => localStorage.setItem(key(), JSON.stringify(watches));

function urlOf({ wikiID, name, event, board }: News): string {
    const wikis = service("wikis");
    if (event === "reported") return wikis.url(wikiID, board);
    return wikis.url(wikiID, "Special:Log", event === "blocked" ? { type: "block", page: `User:${name}` } : { page: name });
}

function textOf({ name, event, by, duration }: News): string {
    const key = event !== "blocked" || !duration ? event : duration === "infinite" ? "blockedIndefinitely" : "blockedFor";
    return i18n.t(`follow-ups:${by ? "by." : ""}${key}`, { name, by, duration, interpolation: { escapeValue: false } }) as string;
}

function tell(news: News): void {
    SageUI.showSnackbar(textOf(news), {
        variant: "info", autoHideDuration: 15000,
        action: <Button color="inherit" size="small" onClick={() => window.open(urlOf(news), "_blank", "noopener")}>{i18n.t("follow-ups:view")}</Button>,
    });
}

function Watcher(): null {
    const version = added.useValue();
    const listener = React.useRef<ReturnType<typeof listen>>(null);

    React.useEffect(() => {
        listener.current = listen(read, write, tell);
        const changed = (e: StorageEvent) => { if (e.key === key()) listener.current.sync(); };
        window.addEventListener("storage", changed);
        const interval = setInterval(() => listener.current.tidy(), 10 * 60 * 1000);
        return () => {
            window.removeEventListener("storage", changed);
            clearInterval(interval);
            listener.current.stop();
        };
    }, []);
    React.useEffect(() => listener.current.sync(), [version]);
    return null;
}

export function activate(ctx: ExtensionContext): void {
    ctx.contribute("action.done", (action: string, { wikiID, user, pageTitle }: Subject, options: Record<string, unknown>) => {
        write(follow(read(), { action, wikiID, user, pageTitle, goodFaith: options.goodFaith === true }, Date.now()));
        added.set(added.get() + 1);
    });
    ctx.contribute("overlay", Watcher);
}
