// A test for a new recent changes driver - used in development as a test to base WMFFeedOvserver on, but this
// file may be useful for other people. Thanks to Chlod for WikimediaStreams.

import WikimediaStream from "wikimedia-streams";

// Connect to the streams we need
// Individual clients can choose to use as many streams as they like
const stream = new WikimediaStream([
    "page-create", // Page creations
    "page-delete", // Page deletions
    "page-links-change", // Page link changes (TODO: not exactly sure what this does)
    "page-move", // Page moves
    "page-properties-change", // Page property changes - again not too sure on this
    "page-undelete", // Page restorations
    "revision-create", // Edits
    "revision-score", // ORES
    // "mediawiki.revision-visibility-change" // Used to hide revisions when they are deleted - see notes

    // We don't support recentchange as it's redundant
]);


enum TeyoraEditType {
    Edit = "edit",
    New = "new",
    Move = "move",
    Delete = "delete",
    Undelete = "undelete",
    Protect = "protect",
    Unprotect = "unprotect",
    Hide = "hide",
    Unhide = "unhide",
    Block = "block",
    Unblock = "unblock",
}

interface TeyoraEditInfo {
    wiki: string; // The wiki the edit was made on
    page: string; // The page the edit was made on
    type: TeyoraEditType; // The type of edit
    revID: number; // The revision ID of the edit
    previousRevID: number; // The revision ID of the previous edit
    teyoraRevID: string; // The associated Teyora revision ID (i.e. enwiki_12345)
    user: object;   // The user who made the edit
    editSummary: string; // The edit summary
    editSummaryFormatted: string; // The edit summary, formatted
    timestamp: string; // The timestamp of the edit
    byteDifference: number; // The difference in bytes between the edit and the previous revision
    oresInfo: object; // The ORES info
    minor: boolean; // Whether the edit was minor
    live: boolean; // Whether this came from a live (true) or static (false) feed
    other: object; // Other info for different types of edits
}

interface PendingORESEdit {
    wiki: string;
    waitingSince: number; // Waiting since is used to timeout edits that don't get a score and send them
    editInfo: TeyoraEditInfo;
};

const oresSupported = ["arwiki", "bnwiki", "bswiki", "cawiki", "cswiki", "dewiki", "elwiki", "enwiki", "enwiktionary", "eswiki", "eswikibooks", "eswikiquote", "etwiki", "euwiki", "fakewiki", "fawiki", "fiwiki", "frwiki", "frwikisource", "glwiki", "hewiki", "hrwiki", "huwiki", "idwiki", "iswiki", "itwiki", "jawiki", "kowiki", "lvwiki", "nlwiki", "nowiki", "plwiki", "ptwiki", "rowiki", "ruwiki", "simplewiki", "sqwiki", "srwiki", "svwiki", "tawiki", "testwiki", "trwiki", "ukwiki", "viwiki", "wikidatawiki", "zhwiki"];

// Create a map of pending ORES edits
let pendingORESEdits: { [key: string]: PendingORESEdit } = {};

// Edits
stream.on("revision-create", async (data) => {
    // Check if the revision is from an ORES wiki (temp return)
    if (!oresSupported.includes(data.database)) return; // temp

    // Add edit info to the pending ORES edits
    pendingORESEdits[`${data.database}_${data.rev_id}`] ={
        wiki: data.database,
        waitingSince: Date.now(),
        editInfo: {
            wiki: data.database,
            page: data.page_title,
            type: TeyoraEditType.Edit,
            revID: data.rev_id,
            previousRevID: data.rev_parent_id,
            teyoraRevID: `${data.database}_${data.rev_id}`,
            user: data.performer,
            editSummary: data.comment,
            editSummaryFormatted: data.parsedcomment,
            timestamp: data.rev_timestamp,
            byteDifference: data.rev_len,
            oresInfo: null,
            minor: data.rev_minor_edit,
            other: null,
            live: true
        }
    };
    console.log(`New ORES supported edit on ${data.database}: ${data.page_title} ${data.rev_id}
    Queue length: ${Object.keys(pendingORESEdits).length}`);
});

// ORES
stream.on("revision-score", async (data) => {
    // No need to check ORES as we can only get here with it

    // Get the teyora revision ID
    const teyoraRevID = `${data.database}_${data.rev_id}`;

    // If the revision is not in the pending ORES edits, return
    if (!pendingORESEdits[teyoraRevID]) {
        console.log(`Hmm: Revision ${teyoraRevID} not in pending ORES edits (this is fine on startup)`);
        return;
    }

    // Set the ORES info in the edit info
    pendingORESEdits[teyoraRevID].editInfo.oresInfo = data;

    // Console log the Queue length
    console.log(`ORES score for ${teyoraRevID} recieved after ${Date.now() - pendingORESEdits[teyoraRevID].waitingSince}ms
    Queue length: ${Object.keys(pendingORESEdits).length}`);

    //TODO: Dispatch the edit
    // Remove the revision from the pending ORES edits
    delete pendingORESEdits[teyoraRevID];

});

// Dispatch the pending ORES edits older than 30 seconds
setInterval(async () => {
    let keys = Object.keys(pendingORESEdits);
    for (let i = 0; i < keys.length; i++) {
        if (Date.now() - pendingORESEdits[keys[i]].waitingSince > 30000) {
            console.log(`TIMEOUT: Dispatching ${keys[i]} without ORES score`);
            // TODO: add dispatch here despite lacking details
            delete pendingORESEdits[keys[i]];
        }
    }
    console.log("30 second clear cycle done");
}, 30000);




// Create event handles for each stream
stream.on("page-create", (data) => {
    // Do something with the data
});

stream.on("page-delete", (data) => {
    // Do something with the data
});

stream.on("page-links-change", (data) => {
    // Do something with the data
});

stream.on("page-move", (data) => {
    // Do something with the data
});

stream.on("page-properties-change", (data) => {
    // Do something with the data
});

stream.on("page-undelete", (data) => {
    // Do something with the data
});