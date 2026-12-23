
export const isIPAddress = (user: string): boolean => isUnregistered(user) && !user.startsWith("~");

export const isUnregistered = (user: string): boolean =>
    /^~\d{4}-/.test(user) || /^\d{1,3}(\.\d{1,3}){3}$/.test(user) || (user.includes(":") && /^[0-9a-f:]+$/i.test(user));
