import express from "express";

const router = express.Router();

router.get("/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Binary Prediction Market API is running",
        version: "v1"
    });
});

export default router;