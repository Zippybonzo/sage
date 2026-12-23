import { allowed, and, asc, BackendContext, count, desc, eq, ExtensionRequest, HttpError, KernelServices, schema, SageDB, WikiSupport } from "@sage/backend";
import { mayAskFrom, MAX_NOTE, REVIEW_FILTERS, WikiStanding } from "../../../common/src/approval";
import { SUPER_OVERLORD } from "../../../common/src/permissions";

const { approvalRequests, users } = schema;
const PAGE = 25;

type Record = (r: ExtensionRequest, action: string, target: string, details: string) => Promise<unknown>;

const isStaff = (user: schema.UserEntry) => user.isAdmin || user.isOverlord || user.userID === SUPER_OVERLORD;

async function latestDecline(db: Pick<SageDB["client"], "select">, userID: string): Promise<Date | null> {
    const [found] = await db.select({ date: approvalRequests.reviewDate }).from(approvalRequests)
        .where(and(eq(approvalRequests.userID, userID), eq(approvalRequests.status, "declined"))).orderBy(desc(approvalRequests.requestID)).limit(1);
    return found?.date ?? null;
}

async function standing(r: ExtensionRequest, url: string): Promise<WikiStanding> {
    const answer = await r.wikiClient().get(`${url}/w/api.php?action=query&meta=userinfo&uiprop=groups%7Ceditcount%7Cregistrationdate%7Cblockinfo&format=json&formatversion=2`)
        .catch((e: Error): null => { r.log.warn(`Could not check a request: ${e.message}`); return null; });
    const user = answer?.data?.query?.userinfo;
    if (!user || user.anon || !Array.isArray(user.groups)) throw new HttpError(502, "admin:errors.wikiCheck");
    return {
        username: String(user.name), groups: user.groups.map(String), editCount: Number(user.editcount) || 0, registered: user.registrationdate ?? null,
        block: user.blockid === undefined ? null : user.blockpartial ? "partial" : "full",
    };
}

export const settle = (r: ExtensionRequest, userID: string) => r.db.client.update(approvalRequests)
    .set({ status: "approved", reviewedBy: r.user.username, reviewDate: new Date() })
    .where(and(eq(approvalRequests.userID, userID), eq(approvalRequests.status, "pending")));

export function addRequests(ctx: BackendContext, record: Record): void {
    const permissions = ctx.use<KernelServices["permissions"]>("permissions");

    ctx.route("get", "approval", "approval.request", async r => {
        const [[request], declined] = await Promise.all([
            r.db.client.select().from(approvalRequests).where(eq(approvalRequests.userID, r.user.userID)).orderBy(desc(approvalRequests.requestID)).limit(1),
            latestDecline(r.db.client, r.user.userID),
        ]);
        const from = mayAskFrom(r.user.creationDate, declined);
        return {
            needed: !r.user.isApproved && !isStaff(r.user),
            from, open: from.getTime() <= Date.now(),
            request: request && { id: request.requestID, wikiID: request.wikiID, status: request.status, date: request.requestDate, reviewNote: request.reviewNote },
        };
    });

    ctx.route("put", "approval", "approval.request", async r => {
        const { wikiID, note = "" } = r.body;
        if (typeof wikiID !== "string" || typeof note !== "string" || note.length > MAX_NOTE) throw new HttpError(400, "admin:errors.badRequest");
        const wiki = Object.prototype.hasOwnProperty.call(WikiSupport, wikiID) ? WikiSupport[wikiID] : null;

        if (!wiki || wikiID.startsWith("test") || wiki.supportMap?.canBeUsedToAutoApprove === false) throw new HttpError(400, "admin:errors.wikiNotAccepted");
        if (r.user.isApproved || isStaff(r.user)) throw new HttpError(400, "admin:errors.alreadyApproved");
        if (!allowed(`approval:${r.user.userID}`, 5)) throw new HttpError(429, "errors:server.tooManyRequests");

        const check = async (db: Pick<SageDB["client"], "select">) => {
            if (mayAskFrom(r.user.creationDate, await latestDecline(db, r.user.userID)).getTime() > Date.now()) throw new HttpError(400, "admin:errors.tooSoon");
            const [waiting] = await db.select({ id: approvalRequests.requestID }).from(approvalRequests)
                .where(and(eq(approvalRequests.userID, r.user.userID), eq(approvalRequests.status, "pending"))).limit(1);
            if (waiting) throw new HttpError(409, "admin:errors.alreadyAsked");
        };
        await check(r.db.client);
        const wikiInfo = await standing(r, wiki.url);
        await r.db.client.transaction(async tx => {
            await tx.select({ id: users.userID }).from(users).where(eq(users.userID, r.user.userID)).for("update");
            await check(tx);
            await tx.insert(approvalRequests).values({ userID: r.user.userID, wikiID, note: note.trim(), wikiInfo, requestDate: new Date() });
        });
        await record(r, "AskApproval", r.user.userID, "");
    });

    ctx.route("delete", "approval", "approval.request", async r => {
        await r.db.client.update(approvalRequests).set({ status: "withdrawn" })
            .where(and(eq(approvalRequests.userID, r.user.userID), eq(approvalRequests.status, "pending")));
    });

    ctx.route("get", "requests", "users.manage", async r => {
        const status = REVIEW_FILTERS.find(f => f === (r.query.filter ?? "pending"));
        const page = Number(r.query.page ?? 0);
        if (!status) throw new HttpError(400, "admin:errors.unknownFilter");
        if (!Number.isSafeInteger(page) || page < 0 || page > 100000) throw new HttpError(400, "admin:errors.badPageNumber");
        const where = and(eq(approvalRequests.status, status), status === "pending" ? eq(users.isApproved, false) : undefined);
        const [rows, [{ total }]] = await Promise.all([
            r.db.client.select({ request: approvalRequests, user: users }).from(approvalRequests).innerJoin(users, eq(users.userID, approvalRequests.userID)).where(where)
                .orderBy(status === "pending" ? asc(approvalRequests.requestID) : desc(approvalRequests.reviewDate)).limit(PAGE).offset(page * PAGE),
            r.db.client.select({ total: count() }).from(approvalRequests).innerJoin(users, eq(users.userID, approvalRequests.userID)).where(where),
        ]);
        const manageable = await permissions.manageable(r.user, rows.map(row => row.user));
        return { rows: rows.map(({ request, user }) => ({ ...request, user, editable: manageable.has(user.userID) && user.userID !== r.user.userID })), total, pageSize: PAGE };
    });

    ctx.route("put", "request", "users.manage", async r => {
        const { requestID, approve, reason = "" } = r.body;
        if (!Number.isSafeInteger(requestID) || typeof approve !== "boolean" || typeof reason !== "string") throw new HttpError(400, "admin:errors.badRequest");
        const reviewNote = reason.trim().slice(0, 300);
        if (!approve && !reviewNote) throw new HttpError(400, "admin:errors.giveReason");

        const userID = await r.db.client.transaction(async tx => {
            const [request] = await tx.select().from(approvalRequests).where(eq(approvalRequests.requestID, requestID)).for("update");
            if (!request) throw new HttpError(404, "admin:errors.requestNotFound");
            if (request.status !== "pending") throw new HttpError(409, "admin:errors.alreadyDecided");
            const [user] = await tx.select().from(users).where(eq(users.userID, request.userID)).limit(1);
            if (user.userID === r.user.userID || !(await permissions.manageable(r.user, [user])).has(user.userID)) throw new HttpError(403, "admin:errors.cannotChangeUser");
            await tx.update(approvalRequests).set({ status: approve ? "approved" : "declined", reviewedBy: r.user.username, reviewDate: new Date(), reviewNote })
                .where(eq(approvalRequests.requestID, requestID));
            if (approve) await permissions.setUser(r.user, user.userID, { isApproved: true });
            return user.userID;
        });
        await record(r, approve ? "AcceptApproval" : "DeclineApproval", userID, JSON.stringify({ reason: reviewNote || undefined }));
    });
}
