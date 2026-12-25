export const EVERY_WIKI = "*";

export const isEvery = (wikis: string[] | undefined): boolean => wikis?.includes(EVERY_WIKI) ?? false;

export const hasWiki = (wikis: string[] | undefined, id: string): boolean => isEvery(wikis) || (wikis?.includes(id) ?? false);

export const expand = (wikis: string[] | undefined, all: string[]): string[] => isEvery(wikis) ? all : wikis ?? [];

export function feedWikis(wanted: string[], inWorkspace: string[]): string[] {
    if (isEvery(wanted)) return inWorkspace;
    const here = new Set(inWorkspace);
    return wanted.filter(id => here.has(id));
}
