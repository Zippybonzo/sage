/**
 * This file contains two things:
 * 1. Your JWT secret, which is used to sign your JWTs (what users use to authenticate)
 * 2. Any OAuth2 secrets, which are used to authenticate external APIs and make requests
 * 
 * WARNING: You must keep this file private. Failing to do so will expose your instance
 * and users to the possibility of unauthorized access.
 * 
 * REMEMBER: Rename this file to BackendSecretConstants.ts and add your secret keys, or
 * the build will fail.
 *
 * Or leave this alone and set SAGE_JWT_SECRET, SAGE_OAUTH_CLIENT_ID, SAGE_OAUTH_CLIENT_SECRET and
 * SAGE_DATABASE_URL in the environment, which take priority over this file.
 */

export const SAGE_BACKEND_JWT_SECRET = "YOUR_JWT_SECRET";
export const SAGE_BACKEND_OAUTH1A_CLIENT_ID = "YOUR_OAUTH1A_CLIENT_ID";
export const SAGE_BACKEND_OAUTH1A_CLIENT_SECRET = "YOUR_OAUTH1A_CLIENT_SECRET";

// Your MariaDB connection string (see CONTRIBUTING.md)
// The SAGE_DATABASE_URL environment variable takes priority over this
export const SAGE_BACKEND_DATABASE_URL = "mysql://sage:YOUR_DATABASE_PASSWORD@127.0.0.1:3306/sage";
