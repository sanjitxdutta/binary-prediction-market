import { z } from "zod";

export const onrampSchema = z.object({
    amount: z
        .number()
        .positive("Amount must be greater than zero")
        .finite("Amount must be a valid number")
});