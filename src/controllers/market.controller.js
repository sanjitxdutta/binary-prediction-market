import User from "../models/User.js";
import Market from "../models/Market.js";
import WalletEvent from "../models/WalletEvent.js";

export const createMarket = async (req, res) => {
    try {
        const { title, initialWager, bet, expiry } = req.body;

        const userId = req.userId;

        // Check user balance
        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        if (user.balance < initialWager) {
            return res.status(400).json({
                success: false,
                message: "Insufficient wallet balance"
            });
        }

        // Deduct creator's stake
        user.balance -= initialWager;
        await user.save();

        // Create market
        const market = await Market.create({
            title,
            initialWager,
            bet,
            creatorId: userId,
            expiry
        });

        // Record wallet event
        await WalletEvent.create({
            userId,
            transtype: "created",
            amount: initialWager,
            externalId: market._id
        });

        return res.status(201).json({
            success: true,
            message: "Market created successfully",
            market,
            balance: user.balance
        });

    } catch (error) {
        console.error("Create market error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

export const getMarkets = async (req, res) => {
    try {
        const markets = await Market.find().sort({
            createdAt: -1
        });

        return res.status(200).json({
            success: true,
            count: markets.length,
            markets
        });

    } catch (error) {
        console.error("Get markets error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};