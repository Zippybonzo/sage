const MINUTE = 60 * 1000;
let counts = new Map<string, number>();
let started = Date.now();

export function allowed(key: string, perMinute: number): boolean {
    if (Date.now() - started > MINUTE) {
        counts = new Map();
        started = Date.now();
    }
    const count = (counts.get(key) ?? 0) + 1;
    counts.set(key, count);
    return count <= perMinute;
}
