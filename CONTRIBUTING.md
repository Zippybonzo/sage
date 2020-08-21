# Out of date. I'll fix this later.

# Contributing to RedWarn

We've made the general setup process easy. The only catch is that everything runs with Node, since it's a hassle to have to work with 

## Preparing the Environment
1. Ensure that you have Node 12.8.2 (or later) installed.
2. Ensure that you have installed the `typescript` npm package globally.
   If you haven't, run the following command:
   ```sh
   npm install -g typescript
   ```
3. **(optional)** Make sure that you have a GPG key set up alongside your Git client so you can sign your commits.

## Setting Up
1. Clone the RedWarn repository.
2. Download all required npm dependencies with the following command:
   ```sh
   npm install
   ```
3. Build the webpack with the following command:
   ```sh
   npm run build
   ```
4. RedWarn should now be bundled up. Since the script in the `html/scripts` folder is symlinked to the `build/` script, you can just open RedWarn's primary interface using the `index.html` file found in `html/` as is.

## Additional Notes

* Every time you make a change, you'll have to rebuild the bundle using the same command you used in step 3.
* As of 21 August 2020, there is no feature that requires you to run `html/index.html` in a web server, but if you want to do that, then you're free to do so.
* The `html/` folder has a few static files, and while you might have the urge to get rid of them since we can instead just make a purely-React file, we do have to consider that it works as a polyfill if:
    * The user does not have a fast internet connection and cannot quickly load the RedWarn React script.
    * The user has JavaScript disabled.
    * The user's connection drops while loading the RedWarn React script.
    
## Directory Tree
An explainer of files and directories.

- **API** (`api`) - The RedWarn backend, which handles everything Wikipedia.
- **Build Output** (`build`, artifact directory) - The output of the webpack builds.