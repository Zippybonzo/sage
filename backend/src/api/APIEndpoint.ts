import RedWarnBackendServer from "../RedWarnBackendServer";
import Logger from "bunyan";
import express from "express";
import makeAPIError from "./APIError";

export interface APIEndpointOptions {

    /* HTTP-related */
    pathMatch : RegExpExecArray;
    req : express.Request;
    res : express.Response;

    /* Server-related */
    server : RedWarnBackendServer;
    log : Logger;

}

/**
 * The APIEndpoint is an abstract class which handles HTTP requests on
 * specific paths. The path that the class listens on is provided by
 * a regular expression. This regular expression is tested against the
 * path and the results are also passed onto the handler.
 */
export default abstract class APIEndpoint {

    abstract methods: string[];
    abstract path: RegExp;

    /* Add more tidbits later. */

    async processHTTPRequest(options: APIEndpointOptions) : Promise<Record<string, any>> {
        // Check if the methods matches.
        if (!this.methods.includes(options.req.method))
            return makeAPIError(
                405,
                `This endpoint does not accept the ${options.req.method} methods.`,
                {
                    accepts: this.methods
                }
            );

        return this.handleRequest(options);
    }

    abstract async handleRequest(options: APIEndpointOptions) : Promise<Record<string, any>>;

}

