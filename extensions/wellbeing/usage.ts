export const MINUTE = 60 * 1000;
export const ACTIVE_FOR = 2 * MINUTE;
export const RESTED_AFTER = 5 * MINUTE;
export const SNOOZE = 5 * MINUTE;

export interface Usage {
    day: string;
    today: number;
    stretch: number;
    snoozed: number;
    lastTick: number;
    lastInput: number;
    asking: "break" | "limit" | null;
    breakUntil: number;
    limitDay: string;
}

export const NOTHING: Usage = { day: "", today: 0, stretch: 0, snoozed: 0, lastTick: 0, lastInput: 0, asking: null, breakUntil: 0, limitDay: "" };

const dayOf = (now: number): string => {
    const date = new Date(now);
    return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
};

export function tick(usage: Usage, now: number, input: number): Usage {
    const day = dayOf(now);
    const sameDay = day === usage.day;
    const next = { ...usage, day, today: sameDay ? usage.today : 0, asking: sameDay || usage.asking !== "limit" ? usage.asking : null, lastTick: now, lastInput: Math.max(usage.lastInput, input) };
    if (next.breakUntil) return next;

    const idle = now - next.lastInput;
    if (idle >= RESTED_AFTER) return { ...next, stretch: 0, snoozed: 0, asking: next.asking === "break" ? null : next.asking };
    if (next.asking || idle >= ACTIVE_FOR) return next;
    const gap = now - usage.lastTick;
    const passed = gap > 0 && gap <= ACTIVE_FOR ? gap : 0;
    return { ...next, today: next.today + passed, stretch: next.stretch + passed };
}

export function due(usage: Usage, interval: number, limit: number): Usage["asking"] {
    if (usage.asking || usage.breakUntil) return null;
    if (limit && usage.today >= limit && usage.limitDay !== usage.day) return "limit";
    if (interval && usage.stretch >= interval + usage.snoozed) return "break";
    return null;
}

export const snooze = (usage: Usage, interval: number): Usage => ({ ...usage, asking: null, snoozed: Math.max(0, usage.stretch - interval) + SNOOZE });
export const startOver = (usage: Usage): Usage => ({ ...usage, asking: null, breakUntil: 0, stretch: 0, snoozed: 0 });
export const startBreak = (usage: Usage, now: number, length: number): Usage => ({ ...startOver(usage), breakUntil: now + length });
export const passLimit = (usage: Usage): Usage => ({ ...usage, asking: null, limitDay: usage.day });
