import { createStore } from "@sage/frontend";

export const handledStore = createStore<Record<string, string>>({}); // Edit to who handled it
export const seenStore = createStore<ReadonlySet<string>>(new Set());

export const openStore = createStore<string>("");

export const editKey = (wikiID: string, revisionID: number): string => `${wikiID}:${revisionID}`;
export const markSeen = (id: string): void => seenStore.set(new Set(seenStore.get()).add(id));
