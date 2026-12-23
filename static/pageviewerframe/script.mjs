/*
static/pageviewerframe/script.mjs
Runs inside the frame that shows a wiki page.
*/

document.addEventListener("click", event => {
    const anchor = event.target.closest?.("a[href^='#']");
    if (!anchor) return;
    event.preventDefault();
    document.getElementById(decodeURIComponent(anchor.getAttribute("href").slice(1)))?.scrollIntoView();
});
