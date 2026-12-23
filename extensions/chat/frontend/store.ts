import { api, createStore, currentUser, i18n, SageUI, service, UserProfile } from "@sage/frontend";

export interface Message {
    messageID: number;
    channel: string;
    userID: string;
    username: string;
    profile: UserProfile | null;
    text: string;
    isImportant: boolean;
    date: string;
}

export type Channel = "chat" | "notices";

export const lists: Record<Channel, ReturnType<typeof createStore<Message[]>>> = { chat: createStore<Message[]>([]), notices: createStore<Message[]>([]) };
export const unread = createStore<Record<Channel, number>>({ chat: 0, notices: 0 });
export const panel = createStore<{ open: boolean, channel: Channel }>({ open: false, channel: "chat" });

export const markRead = (channel: Channel): void => {
    if (unread.get()[channel] > 0) unread.set({ ...unread.get(), [channel]: 0 });
};

export async function load(workspaceID: string): Promise<void> {
    const [chat, notices] = await Promise.all([
        api("chat").get<Message[]>("messages", { workspaceID }), api("chat").get<Message[]>("notices"),
    ]);
    lists.chat.set(chat);
    lists.notices.set(notices);
}

export function follow(): () => void {
    const { on } = service("workspaces");
    const channelOf = (id: string): Channel => id === "notices" ? "notices" : "chat";
    const stops = [
        on("message", (message: Message) => {
            const channel = channelOf(message.channel);
            lists[channel].set([...lists[channel].get(), message].slice(-100));
            if (message.userID === currentUser().userID) return;
            const { open, channel: showing } = panel.get();
            if (open && showing === channel) return;
            unread.set({ ...unread.get(), [channel]: unread.get()[channel] + 1 });
            if (message.isImportant) {
                const user = message.username.replace(/^[^:]+:/, "");
                SageUI.showSnackbar(i18n.t("chat:newNotice", { user, text: message.text }), { variant: "warning", autoHideDuration: 15000 });
            }
        }),
        on("message.removed", ({ messageID, channel }) => {
            const list = lists[channelOf(channel)];
            list.set(list.get().filter(m => m.messageID !== messageID));
        }),
    ];
    return () => stops.forEach(stop => stop());
}
