import express from "express";

import authRouter from "./auth.routes.js";
import walletRouter from "./wallet.routes.js";

const router = express.Router();

router.use("/", authRouter);
router.use("/", walletRouter);

router.get("/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Binary Prediction Market API is running",
        version: "v1"
    });
});

export default router;