import { z } from "zod";

export const createMarketSchema = z.object({
    title: z
        .string()
        .trim()
        .min(5, "Title must be at least 5 characters"),

    initialWager: z
        .number()
        .positive("Initial wager must be greater than zero")
        .finite("Initial wager must be a valid number"),

    bet: z
        .enum(["yes", "no"], {
            error: "Bet must be either yes or no"
        }),

    expiry: z
        .string()
        .datetime("Expiry must be a valid ISO date")
});

export const resolveMarketSchema = z.object({
    resolution: z.enum(["yes", "no"], {
        error: "Resolution must be either yes or no"
    })
});