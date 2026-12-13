import mongoose from "mongoose";

const walletEventSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        transtype: {
            type: String,
            enum: [
                "onramp",
                "created",
                "bet",
                "payout",
                "refund"
            ],
            required: true
        },

        amount: {
            type: Number,
            required: true
        },

        externalId: {
            type: mongoose.Schema.Types.Mixed,
            default: null
        }
    },
    {
        timestamps: true
    }
);

const WalletEvent = mongoose.model(
    "WalletEvent",
    walletEventSchema
);

export default WalletEvent;