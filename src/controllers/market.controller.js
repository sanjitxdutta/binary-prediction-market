import mongoose from "mongoose";
import User from "../models/User.js";
import Market from "../models/Market.js";
import Bet from "../models/Bet.js";
import WalletEvent from "../models/WalletEvent.js";

const calculateProportionalPayouts = (aggregatedStakes, totalDistributablePool) => {
    const poolPaise = Math.round(totalDistributablePool * 100);
    const entries = Array.from(aggregatedStakes.entries()).map(([userId, betAmount]) => ({
        userId,
        betAmount,
        stakePaise: Math.round(betAmount * 100)
    }));

    const totalWinningStakePaise = entries.reduce((sum, entry) => sum + entry.stakePaise, 0);

    let allocatedPaise = 0;
    const calculated = entries.map((entry) => {
        const exactPaise = (entry.stakePaise * poolPaise) / totalWinningStakePaise;
        const basePaise = Math.floor(exactPaise);
        allocatedPaise += basePaise;

        return {
            userId: entry.userId,
            betAmount: entry.betAmount,
            basePaise,
            remainder: exactPaise - basePaise
        };
    });

    // Distribute any leftover paise to the entries with the largest remainders
    let leftoverPaise = poolPaise - allocatedPaise;
    const byRemainder = [...calculated].sort((a, b) => b.remainder - a.remainder);

    for (let i = 0; i < leftoverPaise; i++) {
        byRemainder[i].basePaise += 1;
    }

    return calculated.map((entry) => ({
        userId: entry.userId,
        betAmount: entry.betAmount,
        payout: Number((entry.basePaise / 100).toFixed(2))
    }));
};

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

export const resolveMarket = async (req, res) => {
    try {
        const { marketId } = req.params;
        const { resolution } = req.body;

        // Validate market ID
        if (!mongoose.Types.ObjectId.isValid(marketId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid market ID"
            });
        }

        // Validate resolution
        if (!["yes", "no"].includes(resolution)) {
            return res.status(400).json({
                success: false,
                message: "Resolution must be yes or no"
            });
        }

        // Find market
        const market = await Market.findById(marketId);

        if (!market) {
            return res.status(404).json({
                success: false,
                message: "Market not found"
            });
        }

        // Check whether market is closed
        if (!market.isClosed) {
            return res.status(400).json({
                success: false,
                message: "Market is still open"
            });
        }

        // Prevent duplicate resolution
        if (market.resolution !== null) {
            return res.status(400).json({
                success: false,
                message: "Market already resolved"
            });
        }

        const totalDistributablePool = Number(
            (market.initialWager + market.totalBetsAmount).toFixed(2)
        );

        let payouts = [];

        if (resolution === market.bet) {
            // Scenario A: Creator wins the entire matched pool
            payouts = [
                {
                    userId: market.creatorId.toString(),
                    betAmount: market.initialWager,
                    payout: totalDistributablePool
                }
            ];
        } else {
            // Scenario B: Opposing bettors win proportionally
            const winningBets = await Bet.find({
                marketId: market._id,
                position: resolution
            });

            if (winningBets.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "No winning participants found for this market"
                });
            }

            // Aggregate multiple bets by the same user
            const aggregatedStakes = new Map();
            for (const bet of winningBets) {
                const key = bet.userId.toString();
                aggregatedStakes.set(key, (aggregatedStakes.get(key) || 0) + bet.betAmount);
            }

            payouts = calculateProportionalPayouts(aggregatedStakes, totalDistributablePool);
        }

        // Verify all winning users exist before locking the market or crediting anyone
        const winnerIds = payouts.map((item) => item.userId);
        const existingUsers = await User.find({ _id: { $in: winnerIds } }).select("_id");

        if (existingUsers.length !== winnerIds.length) {
            return res.status(404).json({
                success: false,
                message: "One or more winning users no longer exist"
            });
        }

        // Atomically claim market resolution to prevent concurrent double-payouts
        const resolvedMarket = await Market.findOneAndUpdate(
            {
                _id: market._id,
                isClosed: true,
                resolution: null
            },
            {
                $set: {
                    resolution,
                    resolvedAt: new Date()
                }
            },
            { returnDocument: "after" }
        );

        if (!resolvedMarket) {
            return res.status(409).json({
                success: false,
                message: "Market already resolved"
            });
        }

        // Credit winner wallets and record payout events
        for (const item of payouts) {
            await User.findByIdAndUpdate(
                item.userId,
                { $inc: { balance: item.payout } },
                { runValidators: true }
            );

            await WalletEvent.create({
                userId: item.userId,
                transtype: "payout",
                amount: item.payout,
                externalId: market._id
            });
        }

        return res.status(200).json({
            success: true,
            message: "Market resolved successfully",
            market: resolvedMarket,
            totalDistributablePool,
            payouts
        });

    } catch (error) {
        console.error("Resolve market error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};