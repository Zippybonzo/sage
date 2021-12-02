import mongoose from "mongoose";
export interface i extends mongoose.Document {
    teyoraRevisionID: string, // The revision ID, used to identify the revision on Teyora
    informationPublic: boolean, // Whether the revision is public or not, only admins can change this, may be automatically set
    wikiID: string, // The wikiID of the revision, e.g. enwiki
    revisionID: string, // The revision ID, used to identify the revision on this wiki
    reviewedBy: Array<any>, // The users who have reviewed the revision (also mirrored in review status)
    reviewStatus: number, // The status of the revision on Teyora,
                            //e.g. 0 = not reviewed, 1 = approved, 2 = reverted, 3 = concerned, 4 = reported
    reviewInfo: any, // The information about the review, e.g. the user who approved/reverted/concerned/reported
    reviewDate: Date, // The date the revision was reviewed last
    reviewSource: string, // The source of the review, e.g. Teyora Website or manually added
    lastReviewed: Date, // The last time the revision was reviewed
}

export const RevisionSchema = new mongoose.Schema({
    teyoraRevisionID: {
        type: String,
        required: true,
        unique: true,
    },
    informationPublic: {
        type: Boolean,
        required: true,
    },
    wikiID: {
        type: String,
        required: true,
    },
    revisionID: {
        type: String,
        required: true,
    },
    reviewedBy: {
        type: Array,
        required: true,
    },
    reviewStatus: {
        type: Number,
        required: true,
    },
    reviewInfo: {
        type: Object,
        required: true,
    },
    reviewDate: {
        type: Date,
        required: true,
    },
    reviewSource: {
        type: String,
        required: true,
    },
    lastReviewed: {
        type: Date,
        required: true,
    },
});