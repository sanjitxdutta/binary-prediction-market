import { z } from "zod";

export const placeBetSchema = z.object({
    marketId: z
        .string()
        .min(1, "Market ID is required"),

    betAmount: z
        .number()
        .positive("Bet amount must be greater than zero")
        .finite("Bet amount must be valid")
});