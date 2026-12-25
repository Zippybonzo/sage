export type TokenType = "csrf" | "rollback" | "patrol";
export const TOKEN_TYPES: TokenType[] = ["csrf", "rollback", "patrol"];

const KEEP = 10 * 60 * 1000;
const MAX = 5000;

export class TokenCache {
    private kept = new Map<string, { time: number, token: Promise<string> }>();

    constructor(private now: () => number = Date.now) {}

    private keyOf = (userID: string, wikiID: string, type: TokenType) => `${userID}:${wikiID}:${type}`;

    set(userID: string, wikiID: string, type: TokenType, token: Promise<string>): void {
        const key = this.keyOf(userID, wikiID, type);
        this.kept.delete(key);
        this.kept.set(key, { time: this.now(), token });
        token.catch(() => { if (this.kept.get(key)?.token === token) this.kept.delete(key); });
        if (this.kept.size > MAX) this.kept.delete(this.kept.keys().next().value);
    }

    get(userID: string, wikiID: string, type: TokenType, load: () => Promise<string>, fresh = false): Promise<string> {
        const found = this.kept.get(this.keyOf(userID, wikiID, type));
        if (!fresh && found && this.now() - found.time < KEEP) return found.token;
        const token = load();
        this.set(userID, wikiID, type, token);
        return token;
    }
}
