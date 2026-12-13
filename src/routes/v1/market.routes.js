import express from "express";

import { createMarket, getMarkets } from "../../controllers/market.controller.js";

import authMiddleware from "../../middlewares/auth.middleware.js";
import validate from "../../middlewares/validate.middleware.js";

import { createMarketSchema } from "../../validators/market.validator.js";

const router = express.Router();

router.post(
    "/createMarket",
    authMiddleware,
    validate(createMarketSchema),
    createMarket
);

router.get(
    "/markets",
    getMarkets
);

export default router;