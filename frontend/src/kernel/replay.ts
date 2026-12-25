const GIVE_UP = 20 * 1000;

export function replay(url: string, seconds: number, onData: (data: string) => boolean): Promise<void> {
    return new Promise((resolve, reject) => {
        const started = Date.now();
        const stream = new EventSource(`${url}?since=${new Date(started - seconds * 1000).toISOString()}`);
        const finish = (problem?: Error) => {
            clearTimeout(timer);
            stream.close();
            if (problem) reject(problem);
            else resolve();
        };
        const timer = setTimeout(finish, GIVE_UP);
        stream.onmessage = ({ data }) => {
            const time = /"timestamp":(\d{10})\b/.exec(data);
            if (!onData(data) || (time && Number(time[1]) * 1000 >= started)) finish();
        };
        stream.onerror = () => { if (stream.readyState === EventSource.CLOSED) finish(new Error("The stream closed")); };
    });
}
