export const RW_DEBUG = process.env.NODE_ENV === "production" ? "production" : "development";

export const RW_GIT_HASH = "21542e57205e31aaf4aed0a9ca2de4b3ea4837e9";

export const RW_FRONTEND_VERSION = "0.1.0";
export const RW_BACKEND_VERSION = "0.1.0";

export const RW_FRONTEND_IDENTIFIER = `${RW_FRONTEND_VERSION}${
    RW_DEBUG ? "d" : "p"
}-${RW_GIT_HASH.substr(0, 6)}`;
export const RW_BACKEND_IDENTIFIER = `${RW_BACKEND_VERSION}${
    RW_DEBUG ? "d" : "p"
}-${RW_GIT_HASH.substr(0, 6)}`;