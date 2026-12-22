# Contributing to sage

We've made the general setup process easy, given you're familiar with the tools and technologies we use.

## Preparing the Environment
1. Ensure that you have the latest version and `npm` installed.
2. **(recommended)** Make sure that you have a GPG key set up alongside your Git client so you can sign your commits.
3. Have MariaDB installed - you can read how later

## Setting Up
sage's build scripts are written in JavaScript for maximum cross-platform compatibility. This means all scripts are executed using Node. No need to worry about packages, since the build scripts rely only on Node modules. 

1. Clone the Sage repository.
2. To setup Sage for development, make sure that your `NODE_ENV` environment variable is unset or set to "development". Otherwise, set it to "production".
3. Download all required dependencies with the `setup` script.
   ```shell script
   # From "sage/"
   node scripts/setup.js
   ```

## Setting up database
1. Install MariaDB, following https://mariadb.org/download/ (on macOS, `brew install mariadb`), and start it.
2. Create a database and a user for sage:
   ```sql
   CREATE DATABASE sage CHARACTER SET utf8mb4;
   CREATE USER 'sage'@'localhost' IDENTIFIED BY 'YOUR_DATABASE_PASSWORD';
   GRANT ALL PRIVILEGES ON sage.* TO 'sage'@'localhost';
   ```
3. Put the connection string in `SAGE_BACKEND_DATABASE_URL` (see below).

The backend creates and updates the tables itself on startup, using the migrations in `backend/drizzle`.
After changing `backend/src/db/schema.ts`, run `npm run db:generate` from `backend/` and commit the result.

## Fill in constants
Ensure you fill in all constants in sage/common, this will make sure that the build scripts work correctly
for your environment.
1. common/src/backend/BackendConstants.ts
2. common/src/Constants.ts
3. Follow the instructions in common/src/backend/DEMOBackendSecretConstants.ts to add relevant keys

## Backend Logging
In case you want to read the logs of the Sage Backend (which uses `bunyan` for logging), you'll also have to install `bunyan` globally and pipe the output there.
1. Install `bunyan` globally with the following:
   ```shell script
   npm install -g bunyan
   ```
2. Pipe the output of the running backend server to `bunyan`.
   ```shell script
   # This works on Windows too.
   npm run dev-start | bunyan
   ```

## Building Sage
**Development**: See the section below - this is for building and testing production ready code.
1. If you're done making changes, the next step is to build Sage. There are three paths to take here.
   * If you're making changes to Sage for eventual production use, you need to use the `build` script at the root.
   * If you're making changes to only one end for eventual production use, you need to use the `build` script in whatever end you're using.
   * If you want to skip dependency checking, you can just directly run `npm run webpack` for the frontend, or `tsc` for the backend. **[end]**
2. Choose the appropriate build script. This is either the `build.js` script at the root folder's scripts, or the `build.js` at each end's scripts.
3. Execute that build script.
   ```shell script
   node scripts/build.js
   ```
4. If you built the backend, the output files should be in `backend/build/`. If you built the frontend, the output script should be in `static/sage.js`.
5. If you have the backend server running, you can now visit Sage production using port `45990`.

## Developing Sage
Since having to Dockerize everything is slow, you can just run Sage's backend server bare on your machine. To do that, follow the following steps:
1. Build the backend at least once with the instructions above on "Building Sage", or by running the following from the `backend/` directory.
   ```shell script
   npm run build
   ```
2. Run the Sage backend server with the following from the `backend/` directory.
   ```shell script
   npm start
   ```
   This should start the Sage backend server. Do note that since Sage uses [bunyan](https://www.npmjs.com/package/bunyan) for logging, the log output is in JSON. You can pass the output to `bunyan-cli` in case you want to read it.
4. The web server should now be available at your system's port `45990`. Opening it should bring you to the Sage frontend - but don't use this port for frontend development.
5. Change into the `frontend/` directory and run the following to start the frontend server.
   ```shell script
   npm install
   npx webpack serve
   ```
   This should start the Sage frontend development server on port `45991`. Opening this should bring you to the Sage frontend.
5. Start developing Sage! Every change you make to the frontend will cause it to automatically
   rebuild and refresh the page in your browser. After you log in, you will need to go to port `45991` again as OAuth redirects to the production port.

## Additional Notes

* [Frontend] Use the development server by running the backend server, then running `npm run serve` from the frontend directory and heading to port 45991 (development) instead of port 45990 (production).
* Though you can theoretically run `index.html` as is, if you don't have the backend, you'll only see the homepage and not be able to interact with the Sage frontend.
* The `static/` folder has a few static files, and while you might have the urge to get rid of them since we can instead just make a purely-React file, we do have to consider that it works as a polyfill if:
    * The user does not have a fast internet connection and cannot quickly load the Sage React script.
    * The user has JavaScript disabled.
    * The user's connection drops while loading the Sage React script.
* The scripts were made without Docker in mind, which means users who don't want to use Docker can just run everything as is (but that's not recommended, of course).
* A security warning: Sage uses JWTs (JSON Web Tokens) to authenticate the client and ensure Oauth tokens aren't stored on server to reduce the risk of external account takeover if your instance is compromised. That being said, DO NOT share your private JWT tokens EVER. Doing so will put your users at risk of token forgery.
    
## Directory Tree
An explainer of files and directories.

- **Backend** (`backend`) - The Sage backend, which handles everything Wikipedia, authentication, etc.
- **Frontend** (`frontend`) - The Sage frontend, which handles the Sage React script. It is made with React.
- **Commons** (`common`) - Common type definitions used by both frontend and backend. Both ends are configured to automatically compile with the commons. Because of this, the commons does not have a `tsconfig.json` file. However, it still has a `package.json` file due to ESLint. 
- **Static** (`static`) - Sage static files, which are usually served by the web handler normally.

## Translations
Sage is flexible and can be translated to many languages and locales, but the default locale is British English (en-GB). Therefore, if you add any new keys to Sage, you MUST ALWAYS add them to the default locale or your pull requests will be rejected.

## Troubleshooting
### TS2307: Cannot find module 'BackendSecretConstants' or its corresponding type declarations.
Ensure you have followed the instructions above. Create your backend secrets as needed, then try again.
### Name or password is incorrect even after updating credentials
You must rebuild Sage after changing any constants.