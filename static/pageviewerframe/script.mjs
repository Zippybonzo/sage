/*
static/pageviewerframe/script.mjs
Module that contains patches and scripts for the pageviewerframe.
*/

window.onload = async () => {
    // For each element on the page with an src attribute, add https to the beginning of the src attribute.
    const elements = document.body.querySelectorAll('[src]');
    console.log(elements);
    for (const element of elements) {
        if (element.src.startsWith('//')) {
            element.src = element.src.replace('//', 'https://');
            // Push the updated src attribute to the console.
            console.log(element.src);
        }
    }
};