export interface UserWarning {
    type: string;
    level: number;
    only?: boolean;
    date: Date | null;
}

const MARKER = /<!--\s*Template:uw-([a-z-]+?)([1-4])(im)?\s*-->/gi;
const SIGNED = /(\d{1,2}):(\d{2}), (\d{1,2}) (\w+) (\d{4}) \(UTC\)/;
const MONTH = 30 * 24 * 60 * 60 * 1000;

export function parseWarnings(wikitext: string): UserWarning[] {
    const markers = [...wikitext.matchAll(MARKER)];
    return markers.map((marker, i) => {
        const after = wikitext.slice(marker.index, markers[i + 1]?.index);
        const signed = SIGNED.exec(after);
        const date = signed ? new Date(`${signed[3]} ${signed[4]} ${signed[5]} ${signed[1]}:${signed[2]} UTC`) : null;
        return { type: marker[1].toLowerCase(), level: Number(marker[2]), ...(marker[3] && { only: true }), date: date && !isNaN(date.getTime()) ? date : null };
    });
}

export function recentWarnings(warnings: UserWarning[], now = new Date()): UserWarning[] {
    return warnings.filter(w => w.date && now.getTime() - w.date.getTime() < MONTH)
        .sort((a, b) => b.date.getTime() - a.date.getTime() || b.level - a.level);
}

export const currentWarning = (warnings: UserWarning[], now?: Date): UserWarning | null => recentWarnings(warnings, now)[0] ?? null;

export const nextLevel = (current: UserWarning | null): number => Math.min((current?.level ?? 0) + 1, 4);

export const isAfter = (edited: Date, warning: UserWarning): boolean => edited.getTime() >= warning.date.getTime() + 60 * 1000;
