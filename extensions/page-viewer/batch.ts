interface Asked<T> { promise: Promise<T>, resolve(value: T): void, reject(problem: Error): void }

export function batcher<T>(load: (group: string, keys: string[]) => Promise<Map<string, T>>, wait: number, most: number): (group: string, key: string) => Promise<T | undefined> {
    const waiting = new Map<string, Map<string, Asked<T | undefined>>>();

    const send = async (group: string, asked: [string, Asked<T | undefined>][]) => {
        try {
            const found = await load(group, asked.map(([key]) => key));
            asked.forEach(([key, { resolve }]) => resolve(found.get(key)));
        } catch (e) {
            asked.forEach(([, { reject }]) => reject(e));
        }
    };

    return (group, key) => {
        if (!waiting.has(group)) {
            waiting.set(group, new Map());
            setTimeout(() => {
                const all = [...waiting.get(group)];
                waiting.delete(group);
                for (let i = 0; i < all.length; i += most) send(group, all.slice(i, i + most));
            }, wait);
        }
        const batch = waiting.get(group);
        if (!batch.has(key)) {
            const asked = {} as Asked<T | undefined>;
            asked.promise = new Promise((resolve, reject) => Object.assign(asked, { resolve, reject }));
            batch.set(key, asked);
        }
        return batch.get(key).promise;
    };
}
