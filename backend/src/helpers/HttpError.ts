export type ErrorParams = Record<string, string | number | { key: string, params?: ErrorParams }>;

export default class HttpError extends Error {
    constructor(public status: number, key: string, public params?: ErrorParams) {
        super(key);
    }
}
