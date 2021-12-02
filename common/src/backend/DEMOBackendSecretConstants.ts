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
 */

export const TY_BACKEND_JWT_SECRET = "YOUR_JWT_SECRET";
export const TY_BACKEND_OAUTH2_CLIENT_ID = "YOUR_OAUTH2_CLIENT_ID";
export const TY_BACKEND_OAUTH2_CLIENT_SECRET = "YOUR_OAUTH2_CLIENT_SECRET";

// ONLY set this if you are using an owner-only OAuth2 consumer - when public you don't need this.
// Make sure this doesn't get out as it allows for direct account access.
// Otherwise, leave it empty.
export const TY_BACKEND_OAUTH2_ACCESS_TOKEN = "";

// Your MongoDB username and password
export const TY_BACKEND_MONGO_USERNAME = "YOUR_MONGO_USERNAME";
export const TY_BACKEND_MONGO_PASSWORD = "YOUR_MONGO_PASSWORD";