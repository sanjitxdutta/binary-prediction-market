import User from "../models/User.js";
import WalletEvent from "../models/WalletEvent.js";

export const onramp = async (req, res) => {
    try {
        const { amount } = req.body;

        const userId = req.userId;

        // Credit user balance
        const user = await User.findByIdAndUpdate(
            userId,
            {
                $inc: {
                    balance: amount
                }
            },
            {
                returnDocument: "after",
                runValidators: true
            }
        );

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        // Record wallet event
        await WalletEvent.create({
            userId,
            transtype: "onramp",
            amount,
            externalId: null
        });

        return res.status(200).json({
            success: true,
            message: "Wallet credited successfully",
            balance: user.balance
        });

    } catch (error) {
        console.error("Onramp error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

export const getTransactions = async (req, res) => {
    try {
        const userId = req.userId;

        const transactions = await WalletEvent.find({
            userId
        }).sort({
            createdAt: -1
        });

        return res.status(200).json({
            success: true,
            count: transactions.length,
            transactions
        });

    } catch (error) {
        console.error("Transaction history error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};