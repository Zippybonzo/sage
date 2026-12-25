import { createStore, FeedConfig, FeedEdit, service } from "@sage/frontend";
import { hasWiki } from "../../../common/src/wiki/scope";

const chosen = createStore<{ workspaceID: string, feedID: string } | null>(null);

const allFeeds = (): FeedConfig[] => service("workspaces").current.get()?.workspaceConfig.feeds ?? [];

function pick(saved: string): FeedConfig | undefined {
    const now = chosen.get();
    const id = now?.workspaceID === service("workspaces").current.get()?.sageWorkspaceID ? now.feedID : saved;
    return allFeeds().find(f => f.id === id) ?? allFeeds()[0];
}

export function useActiveFeed(): FeedConfig | undefined {
    chosen.useValue();
    return pick(service("workspaces").useSetting("activeFeed", ""));
}

export function switchFeed(feedID: string): void {
    const { current, setUserSetting } = service("workspaces");
    if (pick(service("workspaces").setting("activeFeed", ""))?.id === feedID) return;
    chosen.set({ workspaceID: current.get().sageWorkspaceID, feedID });
    setUserSetting("activeFeed", feedID).catch(e => console.warn("Could not remember the feed", e));
}

export function nextFeed(): void {
    const feeds = allFeeds();
    const now = pick(service("workspaces").setting("activeFeed", ""));
    if (feeds.length > 1) switchFeed(feeds[(feeds.findIndex(f => f.id === now.id) + 1) % feeds.length].id);
}

export const upcoming = createStore<FeedEdit[]>([]);

const opened: FeedEdit[] = [];
let position = -1;

export function remember(edit: FeedEdit): void {
    opened.splice(position + 1);
    if (opened[position]?.id !== edit.id) opened.push(edit);
    if (opened.length > 200) opened.shift();
    position = opened.length - 1;
}

export function forget(ids: string[]): void {
    for (let i = opened.length - 1; i >= 0; i--) {
        if (!ids.includes(opened[i].id)) continue;
        opened.splice(i, 1);
        if (i <= position) position--;
    }
}

export const latest = (): FeedEdit | undefined => opened[position];

export function step(by: 1 | -1): FeedEdit | undefined {
    const edit = opened[position + by];
    if (!edit || !hasWiki(service("workspaces").current.get()?.workspaceConfig.wikis, edit.wikiId)) return undefined;
    position += by;
    return edit;
}
