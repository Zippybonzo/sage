export interface SortableEdit { id: string, timestamp: Date, diff: number, revertRisk?: number | null }

export const FEED_SORTS = ["newest", "oldest", "risk", "size", "removed"] as const;
export type FeedSort = typeof FEED_SORTS[number];

export const EDIT_SORTS: FeedSort[] = ["risk", "size", "removed"];

const newest = (a: SortableEdit, b: SortableEdit) => b.timestamp.getTime() - a.timestamp.getTime();

const COMPARE: Record<FeedSort, (a: SortableEdit, b: SortableEdit) => number> = {
    newest,
    oldest: (a, b) => -newest(a, b),
    risk: (a, b) => (b.revertRisk ?? -1) - (a.revertRisk ?? -1),
    size: (a, b) => Math.abs(b.diff) - Math.abs(a.diff),
    removed: (a, b) => a.diff - b.diff,
};

export const sortEdits = <T extends SortableEdit>(edits: T[], sort: FeedSort): T[] => [...edits].sort((a, b) => COMPARE[sort](a, b) || newest(a, b));

export function keepOrder<T extends SortableEdit>(edits: T[], previous: string[]): T[] {
    const places = new Map(previous.map((id, i) => [id, i]));
    return [...edits].sort((a, b) => (places.get(a.id) ?? Infinity) - (places.get(b.id) ?? Infinity) || 0);
}
