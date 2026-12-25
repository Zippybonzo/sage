export async function eachOf<T, R>(items: T[], parallel: number, load: (item: T) => Promise<R>, onFound: (found: R) => boolean): Promise<void> {
    let next = 0;
    let failed = 0;
    let stopped = false;
    let problem: unknown;
    const work = async () => {
        while (!stopped && next < items.length) {
            try {
                const found = await load(items[next++]);
                if (!stopped && !onFound(found)) stopped = true;
            } catch (e) {
                failed++;
                problem = e;
            }
        }
    };
    await Promise.all(Array.from({ length: Math.min(parallel, items.length) }, work));
    if (items.length > 0 && failed === items.length) throw problem;
}
