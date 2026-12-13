import mongoose from "mongoose";

const betSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        marketId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Market",
            required: true
        },
        position: {
            type: String,
            enum: ["yes", "no"],
            required: true
        },
        betAmount: {
            type: Number,
            required: true,
            min: 1
        }
    },
    {
        timestamps: true
    }
);

const Bet = mongoose.model("Bet", betSchema);

export default Bet;