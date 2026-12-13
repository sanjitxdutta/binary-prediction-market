import express from "express";

import { createMarket, getMarkets, resolveMarket } from "../../controllers/market.controller.js";

import authMiddleware from "../../middlewares/auth.middleware.js";
import adminMiddleware from "../../middlewares/admin.middleware.js";
import validate from "../../middlewares/validate.middleware.js";

import {
    createMarketSchema,
    resolveMarketSchema
} from "../../validators/market.validator.js";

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

router.post(
    "/:marketId/resolve",
    adminMiddleware,
    validate(resolveMarketSchema),
    resolveMarket
);

export default router;