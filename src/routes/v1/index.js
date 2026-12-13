import express from "express";

import authRouter from "./auth.routes.js";

const router = express.Router();

router.use("/", authRouter);

router.get("/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Binary Prediction Market API is running",
        version: "v1"
    });
});

export default router;