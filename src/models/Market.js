import mongoose from "mongoose";

const marketSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },

        initialWager: {
            type: Number,
            required: true,
            min: 1
        },

        bet: {
            type: String,
            enum: ["yes", "no"],
            required: true
        },

        creatorId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        expiry: {
            type: Date,
            required: true
        },

        resolution: {
            type: String,
            enum: ["yes", "no", null],
            default: null
        },

        resolvedAt: {
            type: Date,
            default: null
        },

        totalBetsAmount: {
            type: Number,
            default: 0,
            min: 0
        },

        isClosed: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

const Market = mongoose.model("Market", marketSchema);

export default Market;