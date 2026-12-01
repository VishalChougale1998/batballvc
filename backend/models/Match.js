import mongoose from "mongoose";

const MatchSchema = new mongoose.Schema(
    {
        leagueId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "League",
            required: true,
        },

        teamA: {
            type: String,
            required: true,
        },

        teamB: {
            type: String,
            required: true,
        },

        runs: {
            type: Number,
            default: 0,
        },

        wickets: {
            type: Number,
            default: 0,
        },

        overs: {
            type: Number,
            default: 0,
        },

        lastBall: {
            type: String,
            default: "",
        },

        status: {
            type: String,
            default: "LIVE",
        },
    },
    { timestamps: true }
);

export default mongoose.model("Match", MatchSchema);