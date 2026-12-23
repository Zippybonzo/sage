import { BackendContext, desc, eq, getTableColumns, HttpError, SageDB, schema } from "@sage/backend";
import type { WorkspacesService } from "../../workspaces/backend";

const { messages, users, profiles } = schema;
const NOTICES = "notices";

const LIMITS = { chat: { count: 10, window: 30000 }, notice: { count: 3, window: 600000 } };

export function activate(ctx: BackendContext): void {
    const workspaces = ctx.use<WorkspacesService>("workspaces");
    const recent = new Map<string, number[]>();

    const limit = (kind: keyof typeof LIMITS, userID: string) => {
        const { count, window } = LIMITS[kind];
        const key = `${kind}:${userID}`;
        const times = (recent.get(key) ?? []).filter(t => Date.now() - t < window);
        if (times.length >= count) throw new HttpError(429, "chat:errors.youreSendingMessagesToo");
        recent.set(key, [...times, Date.now()]);
    };

    const select = (db: SageDB) => db.client
        .select({ ...getTableColumns(messages), username: users.username, profile: profiles.profile })
        .from(messages)
        .innerJoin(users, eq(users.userID, messages.userID))
        .leftJoin(profiles, eq(profiles.userID, messages.userID));

    const latest = async (db: SageDB, channel: string) =>
        (await select(db).where(eq(messages.channel, channel)).orderBy(desc(messages.messageID)).limit(100)).reverse();

    const post = async (db: SageDB, channel: string, userID: string, text: unknown, isImportant: boolean) => {
        const clean = String(text ?? "").trim();
        if (!clean || clean.length > 500) throw new HttpError(400, "chat:errors.messages500Characters");
        limit(channel === NOTICES ? "notice" : "chat", userID);
        const [{ insertId }] = await db.client.insert(messages).values({ channel, userID, text: clean, isImportant, date: new Date() });
        const [saved] = await select(db).where(eq(messages.messageID, insertId));
        workspaces.publish(channel === NOTICES ? null : channel, "message", saved);
    };

    ctx.route("get", "messages", "chat.use", async r =>
        latest(r.db, (await workspaces.get(r.db, r.query.workspaceID, r.user.userID, ctx.id)).sageWorkspaceID));

    ctx.route("put", "message", "chat.use", async r => {
        const workspace = await workspaces.get(r.db, r.body.workspaceID, r.user.userID, ctx.id);
        await post(r.db, workspace.sageWorkspaceID, r.user.userID, r.body.text, false);
    });

    ctx.route("get", "notices", "chat.use", r => latest(r.db, NOTICES));

    ctx.route("put", "notice", "notices.post", r =>
        post(r.db, NOTICES, r.user.userID, r.body.text, r.body.isImportant === true && r.can("notices.manage")));

    ctx.route("delete", "message", "chat.use", async r => {
        const [message] = await r.db.client.select().from(messages).where(eq(messages.messageID, Number(r.body.messageID) || 0));
        if (!message) throw new HttpError(404, "chat:errors.messageNotFound");
        const isNotice = message.channel === NOTICES;
        const role = isNotice ? null : (await workspaces.get(r.db, message.channel, r.user.userID, ctx.id)).role;
        const allowed = message.userID === r.user.userID || (isNotice ? r.can("notices.manage") : role !== "member");
        if (!allowed) throw new HttpError(403, "chat:errors.onlyRemoveOwnMessages");
        await r.db.client.delete(messages).where(eq(messages.messageID, message.messageID));
        workspaces.publish(isNotice ? null : message.channel, "message.removed", { messageID: message.messageID, channel: message.channel });
    });
}
