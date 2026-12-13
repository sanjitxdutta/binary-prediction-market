import User from "../models/User.js";
import Market from "../models/Market.js";
import Bet from "../models/Bet.js";
import WalletEvent from "../models/WalletEvent.js";

export const placeBet = async (req, res) => {
    try {
        const { marketId, betAmount } = req.body;
        const userId = req.userId;

        // Find market
        const market = await Market.findById(marketId);

        if (!market) {
            return res.status(404).json({
                success: false,
                message: "Market not found"
            });
        }

        // Check if market is closed
        if (market.isClosed) {
            return res.status(400).json({
                success: false,
                message: "Market is already closed"
            });
        }

        // Check market expiry
        if (new Date(market.expiry) <= new Date()) {
            return res.status(400).json({
                success: false,
                message: "Market has expired"
            });
        }

        // Prevent creator from betting on own market
        if (market.creatorId.toString() === userId) {
            return res.status(400).json({
                success: false,
                message: "Creator cannot bet on their own market"
            });
        }

        // Calculate remaining pool
        const remainingPool =
            market.initialWager - market.totalBetsAmount;

        if (betAmount > remainingPool) {
            return res.status(400).json({
                success: false,
                message: `Maximum available bet is ${remainingPool}`
            });
        }

        // Check user balance
        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        if (user.balance < betAmount) {
            return res.status(400).json({
                success: false,
                message: "Insufficient wallet balance"
            });
        }

        // Determine opposite position
        const position = market.bet === "yes" ? "no" : "yes";

        // Deduct wallet balance
        user.balance -= betAmount;
        await user.save();

        // Create bet
        await Bet.create({
            userId,
            marketId,
            position,
            betAmount
        });

        // Update market pool
        market.totalBetsAmount += betAmount;

        // Close market when fully matched
        if (market.totalBetsAmount >= market.initialWager) {
            market.isClosed = true;
        }

        await market.save();

        // Record wallet event
        await WalletEvent.create({
            userId,
            transtype: "bet",
            amount: betAmount,
            externalId: marketId
        });

        return res.status(201).json({
            success: true,
            message: "Bet placed successfully",
            position,
            betAmount,
            remainingPool:
                market.initialWager - market.totalBetsAmount,
            isClosed: market.isClosed,
            balance: user.balance
        });

    } catch (error) {
        console.error("Place bet error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};