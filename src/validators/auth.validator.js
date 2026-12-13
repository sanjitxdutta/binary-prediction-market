import { z } from "zod";

export const signupSchema = z.object({
    username: z
        .string()
        .trim()
        .min(3, "Username must contain at least 3 characters"),

    password: z
        .string()
        .min(6, "Password must contain at least 6 characters")
});

export const signinSchema = z.object({
    username: z
        .string()
        .trim()
        .min(3, "Username is required"),

    password: z
        .string()
        .min(1, "Password is required")
});