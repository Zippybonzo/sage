export const HTTP_ERROR_DESCRIPTIONS = {
    /** 4XX **/
    400: "Bad Request",
    401: "Unauthorized",
    402: "Payment Required",
    403: "Forbidden",
    404: "Not Found",
    405: "Method Not Allowed",
    406: "Not Acceptable",
    407: "Proxy Authentication Required",
    408: "Request Timeout",
    409: "Conflict",
    410: "Gone",
    411: "Length Required",
    412: "Precondition Failed",
    413: "Request Entity Too Large",
    414: "Request-URI Too Long",
    415: "Unsupported Media Type",
    416: "Requested Range Not Satisfiable",
    417: "Expectation Failed",

    /** 5XX **/
    500: "Internal Server Error",
    501: "Not Implemented",
    502: "Bad Gateway",
    503: "Service Unavailable",
    504: "Gateway Timeout",
    505: "HTTP Version Not Supported"
};

type HTTPErrorCode = keyof typeof HTTP_ERROR_DESCRIPTIONS;
export interface APIErrorResponse {

    code: number;
    summary: string;
    message?: string;
    extras?: Record<string, any>;

}

export default function makeAPIError(
    code : HTTPErrorCode,
    message? : string,
    extras? : Record<string, any>
) : APIErrorResponse {
    return {
        code: code,
        summary: HTTP_ERROR_DESCRIPTIONS[code],
        message: message,
        extras: extras
    };
}