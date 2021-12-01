"use strict";
// A test for a new recent changes driver - used in development as a test to base WMFFeedOvserver on, but this
// file may be useful for other people. Thanks to Chlod for WikimediaStreams.
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const wikimedia_streams_1 = __importDefault(require("wikimedia-streams"));
// Connect to the streams we need
// Individual clients can choose to use as many streams as they like
const stream = new wikimedia_streams_1.default([
    "page-create",
    "page-delete",
    "page-links-change",
    "page-move",
    "page-properties-change",
    "page-undelete",
    "revision-create",
    "revision-score", // ORES
    // "mediawiki.revision-visibility-change" // Used to hide revisions when they are deleted - see notes
    // We don't support recentchange as it's redundant
]);
var TeyoraEditType;
(function (TeyoraEditType) {
    TeyoraEditType["Edit"] = "edit";
    TeyoraEditType["New"] = "new";
    TeyoraEditType["Move"] = "move";
    TeyoraEditType["Delete"] = "delete";
    TeyoraEditType["Undelete"] = "undelete";
    TeyoraEditType["Protect"] = "protect";
    TeyoraEditType["Unprotect"] = "unprotect";
    TeyoraEditType["Hide"] = "hide";
    TeyoraEditType["Unhide"] = "unhide";
    TeyoraEditType["Block"] = "block";
    TeyoraEditType["Unblock"] = "unblock";
})(TeyoraEditType || (TeyoraEditType = {}));
;
const oresSupported = ["arwiki", "bnwiki", "bswiki", "cawiki", "cswiki", "dewiki", "elwiki", "enwiki", "enwiktionary", "eswiki", "eswikibooks", "eswikiquote", "etwiki", "euwiki", "fakewiki", "fawiki", "fiwiki", "frwiki", "frwikisource", "glwiki", "hewiki", "hrwiki", "huwiki", "idwiki", "iswiki", "itwiki", "jawiki", "kowiki", "lvwiki", "nlwiki", "nowiki", "plwiki", "ptwiki", "rowiki", "ruwiki", "simplewiki", "sqwiki", "srwiki", "svwiki", "tawiki", "testwiki", "trwiki", "ukwiki", "viwiki", "wikidatawiki", "zhwiki"];
// Create a map of pending ORES edits
let pendingORESEdits = {};
// Edits
stream.on("revision-create", (data) => __awaiter(void 0, void 0, void 0, function* () {
    // Check if the revision is from an ORES wiki (temp return)
    if (!oresSupported.includes(data.database))
        return; // temp
    // Add edit info to the pending ORES edits
    pendingORESEdits[`${data.database}_${data.rev_id}`] = {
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
    Que length: ${Object.keys(pendingORESEdits).length}`);
}));
// ORES
stream.on("revision-score", (data) => __awaiter(void 0, void 0, void 0, function* () {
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
    // Console log the que length
    console.log(`ORES score for ${teyoraRevID} recieved after ${Date.now() - pendingORESEdits[teyoraRevID].waitingSince}ms
    Que length: ${Object.keys(pendingORESEdits).length}`);
    //TODO: Dispatch the edit
    // Remove the revision from the pending ORES edits
    delete pendingORESEdits[teyoraRevID];
}));
// Dispatch the pending ORES edits older than 30 seconds
setInterval(() => __awaiter(void 0, void 0, void 0, function* () {
    let keys = Object.keys(pendingORESEdits);
    for (let i = 0; i < keys.length; i++) {
        if (Date.now() - pendingORESEdits[keys[i]].waitingSince > 30000) {
            console.log(`TIMEOUT: Dispatching ${keys[i]} without ORES score`);
            // TODO: add dispatch here despite lacking details
            delete pendingORESEdits[keys[i]];
        }
    }
    console.log("30 second clear cycle done");
}), 30000);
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
